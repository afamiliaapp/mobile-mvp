'use client';
import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthContext } from '../App';
import * as domainService from '../services/domainService';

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
      details: e.details || '',
      paidBy: e.creator?.name || e.creator?.firstname || 'Family',
    })),
  };
};

interface BudgetContextType {
  budgets: BudgetItem[];
  loading: boolean;
  addBudget: (name: string, total: number) => void;
  updateBudget: (item: BudgetItem) => void;
  deleteBudget: (id: string) => void;
  refreshBudgets: () => Promise<void>;
}

const BudgetContext = createContext<BudgetContextType | undefined>(undefined);

export const BudgetProvider = ({ children }: { children: React.ReactNode }) => {
  const [budgets, setBudgets] = useState<BudgetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const auth = useContext(AuthContext);
  const isAuthenticated = auth?.isAuthenticated;

  const refreshBudgets = async () => {
    try {
      const list = await domainService.getBudgets();
      const mapped = list.map(mapBackendBudget);
      setBudgets(mapped);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(mapped));
    } catch (e) {
      console.error('Failed to fetch budgets', e);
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
      console.error('Failed to create budget', e);
    }
  };

  const updateBudget = async (updated: BudgetItem) => {
    const previous = budgets.find(b => b.id === updated.id);
    setBudgets(prev => prev.map(b => (b.id === updated.id ? updated : b)));

    if (/^\d+$/.test(updated.id)) {
      try {
        // Sync new or deleted expenses when modified from BudgetDetails
        if (previous) {
          const prevIds = new Set(previous.expenses.map((e: any) => String(e.id)));
          const nextIds = new Set(updated.expenses.map((e: any) => String(e.id)));

          for (const exp of updated.expenses) {
            if (!prevIds.has(String(exp.id))) {
              const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(exp.date || '')
                ? exp.date
                : new Date().toISOString().split('T')[0];
              await domainService.createExpense(updated.id, {
                name: exp.name,
                amount: Number(exp.amount),
                expense_date: isoDate,
                category: exp.category,
                details: exp.details,
              });
            }
          }

          for (const oldExp of previous.expenses) {
            if (!nextIds.has(String(oldExp.id)) && /^\d+$/.test(String(oldExp.id))) {
              await domainService.deleteExpense(updated.id, oldExp.id);
            }
          }
        }

        await domainService.updateBudget(updated.id, {
          name: updated.name,
          total_limit: updated.total,
        });
        await refreshBudgets();
      } catch (e) {
        console.error('Failed to update budget', e);
      }
    }
  };

  const deleteBudget = async (id: string) => {
    setBudgets(prev => prev.filter(b => b.id !== id));
    if (/^\d+$/.test(id)) {
      try {
        await domainService.deleteBudget(id);
      } catch (e) {
        console.error('Failed to delete budget', e);
      }
    }
  };

  return (
    <BudgetContext.Provider
      value={{ budgets, loading, addBudget, updateBudget, deleteBudget, refreshBudgets }}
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
