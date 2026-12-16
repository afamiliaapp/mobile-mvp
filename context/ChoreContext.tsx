'use client';
import React, { createContext, useState, useContext, useEffect } from 'react';
import { AuthContext } from '../App';
import * as domainService from '../services/domainService';

export type Chore = {
  id: string;
  title: string;
  description: string;
  assigneeCount: number;
  dueDate: string;
  dueTime: string;
  status: 'open' | 'closed';
  overdue: boolean;
  isoDueDate?: string | null;
};

const formatDisplayDate = (iso?: string | null) => {
  if (!iso) return 'No due date';
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return iso;
  return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString([], {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const mapBackendChore = (c: any): Chore => {
  const dueIso = c.due_date || null;
  const isOverdue =
    !!dueIso && c.status === 'open' && new Date(dueIso) < new Date(new Date().toDateString());
  return {
    id: String(c.id),
    title: c.title,
    description: c.description || '',
    assigneeCount: c.assignee_id ? 1 : 0,
    dueDate: formatDisplayDate(dueIso),
    dueTime: c.due_time || '--:--',
    status: c.status === 'closed' ? 'closed' : 'open',
    overdue: isOverdue,
    isoDueDate: dueIso,
  };
};

const ChoreContext = createContext<any>(null);

export const ChoreProvider = ({ children }: { children: React.ReactNode }) => {
  const [chores, setChores] = useState<Chore[]>([]);
  const auth = useContext(AuthContext);
  const isAuthenticated = auth?.isAuthenticated;

  const refreshChores = async () => {
    try {
      const list = await domainService.getChores();
      setChores(list.map(mapBackendChore));
    } catch (e) {
      console.error('Failed to fetch chores', e);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      refreshChores();
    } else {
      setChores([]);
    }
  }, [isAuthenticated]);

  const addChore = async (newChore: Chore) => {
    setChores(prev => [newChore, ...prev]);
    try {
      const created = await domainService.createChore({
        title: newChore.title,
        description: newChore.description,
        due_date: newChore.isoDueDate ?? null,
        due_time: newChore.dueTime !== '--:--' ? newChore.dueTime : null,
        status: newChore.status,
      });
      setChores(prev =>
        prev.map(c => (c.id === newChore.id ? mapBackendChore(created) : c)),
      );
    } catch (e) {
      console.error('Failed to create chore', e);
    }
  };

  const updateChore = async (updated: Chore) => {
    setChores(prev => prev.map(c => (c.id === updated.id ? updated : c)));
    if (/^\d+$/.test(updated.id)) {
      try {
        await domainService.updateChore(updated.id, {
          title: updated.title,
          description: updated.description,
          due_date: updated.isoDueDate ?? undefined,
          due_time: updated.dueTime !== '--:--' ? updated.dueTime : undefined,
          status: updated.status,
        });
      } catch (e) {
        console.error('Failed to update chore', e);
      }
    }
  };

  const deleteChore = async (id: string) => {
    setChores(prev => prev.filter(c => c.id !== id));
    if (/^\d+$/.test(id)) {
      try {
        await domainService.deleteChore(id);
      } catch (e) {
        console.error('Failed to delete chore', e);
      }
    }
  };

  const toggleStatus = async (id: string) => {
    setChores(prev =>
      prev.map(c =>
        c.id === id
          ? { ...c, status: c.status === 'open' ? 'closed' : 'open' }
          : c,
      ),
    );
    if (/^\d+$/.test(id)) {
      try {
        const updated = await domainService.toggleChore(id);
        setChores(prev =>
          prev.map(c => (c.id === id ? mapBackendChore(updated) : c)),
        );
      } catch (e) {
        console.error('Failed to toggle chore', e);
      }
    }
  };

  return (
    <ChoreContext.Provider
      value={{ chores, addChore, updateChore, deleteChore, toggleStatus, refreshChores }}
    >
      {children}
    </ChoreContext.Provider>
  );
};

export const useChores = () => useContext(ChoreContext);
