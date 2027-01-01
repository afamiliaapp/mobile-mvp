'use client';
import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthContext } from '../App';
import * as domainService from '../services/domainService';
import { uploadPhoto } from '../services/featuresService';
import { resolveMediaUrl } from '../services/config';
import { toIsoDate } from '../utils/dates';
import { showSaveError } from '../utils/showSaveError';

const STORAGE_KEY = '@family_budgets_data';

export type BudgetItem = {
  id: string;
  name: string;
  spend: number;
  remaining: number;
  total: number;
  usedPercent: number;
  expenses: any[];
};

const mapBackendBudget = (b: any): BudgetItem => {
  const total = Number(b.total_limit ?? 0);
  const spend = Number(b.spend ?? 0);
  const remaining = Number(b.remaining ?? total - spend);
  return {
    id: String(b.id),
    name: b.name,
    spend,
    remaining,
    total,
    usedPercent: total > 0 ? Math.round((spend / total) * 100) : 0,
    expenses: (b.expenses || []).map((e: any) => ({
      id: String(e.id),
      name: e.name,
      amount: Number(e.amount),
      date: e.expense_date,
      category: e.category || 'General',
      description: e.details || '',
      time: e.expense_time || '',
      // Expenses saved before this was recorded count as paid by whoever added them.
      paidBy: e.payer?.name || e.creator?.name || 'Family',
      paidById: e.payer?.id ?? e.creator?.id,
      receipt: e.receipt_url
        ? {
            url: e.receipt_url,
            uri: resolveMediaUrl(e.receipt_url),
            fileName: e.receipt_url.split('/').pop(),
          }
        : null,
    })),
  };
};

const toExpensePayload = (e: any) => ({
  name: e.name,
  amount: Number(e.amount),
  // Expenses from the API hold an ISO date; the form adds isoDate.
  expense_date:
    e.isoDate ||
    (/^\d{4}-\d{2}-\d{2}$/.test(e.date || '') ? e.date : toIsoDate(new Date())),
  category: e.category,
  details: e.description,
  expense_time: e.time || undefined,
  paid_by: e.paidById,
  receipt_url: e.receipt?.url,
});

/** Sends a newly chosen receipt photo first, so the expense can point to it. */
const withSavedReceipt = async (e: any) =>
  e.receipt && !e.receipt.url
    ? { ...e, receipt: { ...e.receipt, url: await uploadPhoto(e.receipt) } }
    : e;

interface BudgetContextType {
  budgets: BudgetItem[];
  loading: boolean;
  /** Why this member may not see the family's budgets, or empty. */
  refused: string;
  addBudget: (name: string, total: number) => void;
  updateBudget: (item: BudgetItem) => void;
  deleteBudget: (id: string) => void;
  refreshBudgets: () => Promise<void>;
}

const BudgetContext = createContext<BudgetContextType | undefined>(undefined);

export const BudgetProvider = ({ children }: { children: React.ReactNode }) => {
  const [budgets, setBudgets] = useState<BudgetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refused, setRefused] = useState('');
  const auth = useContext(AuthContext);
  const isAuthenticated = auth?.isAuthenticated;

  const refreshBudgets = async () => {
    try {
      const list = await domainService.getBudgets();
      const mapped = list.map(mapBackendBudget);
      setBudgets(mapped);
      setRefused('');
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(mapped));
    } catch (e) {
      if ((e as any)?.status === 403) {
        setBudgets([]); // also clears the copy kept on the phone
        setRefused((e as any).message);
      } else {
        console.error('Failed to fetch budgets', e);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      refreshBudgets();
    } else {
      setBudgets([]);
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!loading && isAuthenticated) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(budgets)).catch(() => {});
    }
  }, [budgets, loading, isAuthenticated]);

  const addBudget = async (name: string, total: number) => {
    const tempId = `temp-${Date.now()}`;
    const newBudget: BudgetItem = {
      id: tempId,
      name,
      total,
      spend: 0,
      remaining: total,
      usedPercent: 0,
      expenses: [],
    };
    setBudgets(prev => [newBudget, ...prev]);
    try {
      const created = await domainService.createBudget({ name, total_limit: total });
      setBudgets(prev =>
        prev.map(b => (b.id === tempId ? mapBackendBudget(created) : b)),
      );
    } catch (e) {
      setBudgets(prev => prev.filter(b => b.id !== tempId));
      showSaveError('Budget Not Saved', e);
    }
  };

  const updateBudget = async (updated: BudgetItem) => {
    const previous = budgets.find(b => b.id === updated.id);
    setBudgets(prev => prev.map(b => (b.id === updated.id ? updated : b)));

    if (/^\d+$/.test(updated.id)) {
      try {
        // Sync new, edited or deleted expenses when modified from BudgetDetails
        if (previous) {
          const nextIds = new Set(updated.expenses.map((e: any) => String(e.id)));

          for (const exp of updated.expenses) {
            const old = previous.expenses.find(
              (e: any) => String(e.id) === String(exp.id),
            );
            const payload = toExpensePayload(await withSavedReceipt(exp));
            if (!old) {
              await domainService.createExpense(updated.id, payload);
            } else if (
              JSON.stringify(toExpensePayload(old)) !== JSON.stringify(payload)
            ) {
              await domainService.updateExpense(updated.id, exp.id, payload);
            }
          }

          for (const oldExp of previous.expenses) {
            if (!nextIds.has(String(oldExp.id)) && /^\d+$/.test(String(oldExp.id))) {
              await domainService.deleteExpense(updated.id, oldExp.id);
            }
          }
        }

        // Only when the budget itself changed, so saving an expense can't undo
        // another member's rename.
        if (
          !previous ||
          previous.name !== updated.name ||
          previous.total !== updated.total
        ) {
          await domainService.updateBudget(updated.id, {
            name: updated.name,
            total_limit: updated.total,
          });
        }
        await refreshBudgets();
      } catch (e) {
        if (previous) {
          setBudgets(prev => prev.map(b => (b.id === updated.id ? previous : b)));
        }
        showSaveError('Changes Not Saved', e);
        // Some of the changes may have been saved before the failure.
        await refreshBudgets();
      }
    }
  };

  const deleteBudget = async (id: string) => {
    const previous = budgets;
    setBudgets(prev => prev.filter(b => b.id !== id));
    if (/^\d+$/.test(id)) {
      try {
        await domainService.deleteBudget(id);
      } catch (e) {
        setBudgets(previous);
        showSaveError('Budget Not Deleted', e);
      }
    }
  };

  return (
    <BudgetContext.Provider
      value={{ budgets, loading, refused, addBudget, updateBudget, deleteBudget, refreshBudgets }}
    >
      {children}
    </BudgetContext.Provider>
  );
};

export const useBudgets = () => {
  const ctx = useContext(BudgetContext);
  if (!ctx) throw new Error('useBudgets must be used within BudgetProvider');
  return ctx;
};
