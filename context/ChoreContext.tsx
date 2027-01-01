'use client';
import React, { createContext, useState, useContext, useEffect } from 'react';
import { Alert } from 'react-native';
import { AuthContext } from '../App';
import * as domainService from '../services/domainService';
import { useFamily } from './FamilyContext';
import { showSaveError } from '../utils/showSaveError';

export type Chore = {
  id: string;
  title: string;
  description: string;
  assignees: { userId: number; name: string }[];
  dueDate: string;
  dueTime: string;
  status: 'open' | 'closed';
  overdue: boolean;
  isoDueDate?: string | null;
  pointsReward?: number;
  /** Done, but a parent must approve the points. */
  awaitingApproval?: boolean;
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
    assignees: (c.assignees || []).map((u: any) => ({
      userId: u.id,
      name: u.name,
    })),
    dueDate: formatDisplayDate(dueIso),
    dueTime: c.due_time || '--:--',
    status: c.status === 'closed' ? 'closed' : 'open',
    overdue: isOverdue,
    isoDueDate: dueIso,
    pointsReward: c.points_reward || 0,
    awaitingApproval: !!c.awaiting_approval,
  };
};

const ChoreContext = createContext<any>(null);

export const ChoreProvider = ({ children }: { children: React.ReactNode }) => {
  const [chores, setChores] = useState<Chore[]>([]);
  const auth = useContext(AuthContext);
  const isAuthenticated = auth?.isAuthenticated;
  const { isParent } = useFamily();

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
        assignee_ids: newChore.assignees.map(a => a.userId),
        points_reward: newChore.pointsReward,
      });
      setChores(prev =>
        prev.map(c => (c.id === newChore.id ? mapBackendChore(created) : c)),
      );
    } catch (e) {
      setChores(prev => prev.filter(c => c.id !== newChore.id));
      showSaveError('Chore Not Saved', e);
    }
  };

  const updateChore = async (updated: Chore) => {
    const previous = chores.find(c => c.id === updated.id);
    setChores(prev => prev.map(c => (c.id === updated.id ? updated : c)));
    if (/^\d+$/.test(updated.id)) {
      try {
        const saved = await domainService.updateChore(updated.id, {
          title: updated.title,
          description: updated.description,
          due_date: updated.isoDueDate ?? undefined,
          due_time: updated.dueTime !== '--:--' ? updated.dueTime : undefined,
          status: updated.status,
          assignee_ids: updated.assignees.map(a => a.userId),
          points_reward: updated.pointsReward,
        });
        setChores(prev =>
          prev.map(c => (c.id === updated.id ? mapBackendChore(saved) : c)),
        );
      } catch (e) {
        if (previous) {
          setChores(prev => prev.map(c => (c.id === updated.id ? previous : c)));
        }
        showSaveError('Chore Not Updated', e);
      }
    }
  };

  const deleteChore = async (id: string) => {
    const previous = chores;
    setChores(prev => prev.filter(c => c.id !== id));
    if (/^\d+$/.test(id)) {
      try {
        await domainService.deleteChore(id);
      } catch (e) {
        setChores(previous);
        showSaveError('Chore Not Deleted', e);
      }
    }
  };

  const approveChore = async (id: string) => {
    try {
      const saved = await domainService.approveChore(id);
      setChores(prev =>
        prev.map(c => (c.id === id ? mapBackendChore(saved) : c)),
      );
    } catch (e) {
      showSaveError('Chore Not Approved', e);
    }
  };

  const toggleStatus = async (id: string, reopen = false) => {
    const previous = chores.find(c => c.id === id);
    if (previous?.awaitingApproval && isParent && !reopen) {
      Alert.alert(
        'Approve Chore',
        `Award the points for "${previous.title}"?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Reopen', onPress: () => toggleStatus(id, true) },
          { text: 'Approve', onPress: () => approveChore(id) },
        ],
      );
      return;
    }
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
        if (previous) {
          setChores(prev => prev.map(c => (c.id === id ? previous : c)));
        }
        showSaveError('Chore Not Updated', e);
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
