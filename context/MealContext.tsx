import React, { createContext, useContext, useEffect, useState } from 'react';
import { AuthContext } from '../App';
import * as domainService from '../services/domainService';
import { showSaveError } from '../utils/showSaveError';

export interface MealItemType {
  id: string;
  title: string;
  category: string;
  day: string;
  selected: boolean;
  member: string;
  memberId?: number | null;
  notes: string;
  toggleMeal?: (id: string) => void;
}

interface MealContextType {
  meals: MealItemType[];
  addMeal: (data: Omit<MealItemType, 'id' | 'selected'>) => void;
  deleteMeal: (id: string) => void;
  updateMeal: (updatedData: any) => void;
  toggleMeal: (id: string) => void;
  refreshMeals: () => Promise<void>;
}

const mapBackendMeal = (m: any): MealItemType => ({
  id: String(m.id),
  title: m.title,
  category: m.category,
  day: m.day,
  selected: !!m.selected,
  member: m.member?.name || m.member?.firstname || '',
  memberId: m.member_id,
  notes: m.notes || '',
});

const MealContext = createContext<MealContextType | undefined>(undefined);

export const MealProvider = ({ children }: { children: React.ReactNode }) => {
  const [meals, setMeals] = useState<MealItemType[]>([]);
  const auth = useContext(AuthContext);
  const isAuthenticated = auth?.isAuthenticated;

  const refreshMeals = async () => {
    try {
      const list = await domainService.getMeals();
      setMeals(list.map(mapBackendMeal));
    } catch (e) {
      console.error('Failed to fetch meals', e);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      refreshMeals();
    } else {
      setMeals([]);
    }
  }, [isAuthenticated]);

  const addMeal = async (data: Omit<MealItemType, 'id' | 'selected'>) => {
    const tempId = `temp-${Date.now()}`;
    setMeals(prev => [...prev, { id: tempId, selected: false, ...data }]);
    try {
      const created = await domainService.createMeal({
        title: data.title,
        category: data.category,
        day: data.day,
        notes: data.notes || null,
        member_id: data.memberId,
      });
      setMeals(prev =>
        prev.map(m => (m.id === tempId ? mapBackendMeal(created) : m)),
      );
    } catch (e) {
      setMeals(prev => prev.filter(m => m.id !== tempId));
      showSaveError('Meal Not Saved', e);
    }
  };

  const toggleMeal = async (id: string) => {
    setMeals(prev =>
      prev.map(m => (m.id === id ? { ...m, selected: !m.selected } : m)),
    );
    if (/^\d+$/.test(id)) {
      try {
        await domainService.toggleMeal(id);
      } catch (e) {
        setMeals(prev =>
          prev.map(m => (m.id === id ? { ...m, selected: !m.selected } : m)),
        );
        showSaveError('Meal Not Updated', e);
      }
    }
  };

  const deleteMeal = async (id: string) => {
    const previous = meals;
    setMeals(prev => prev.filter(m => m.id !== id));
    if (/^\d+$/.test(id)) {
      try {
        await domainService.deleteMeal(id);
      } catch (e) {
        setMeals(previous);
        showSaveError('Meal Not Deleted', e);
      }
    }
  };

  const updateMeal = async (updatedData: any) => {
    const previous = meals.find(m => m.id === updatedData.id);
    setMeals(prev =>
      prev.map(m =>
        m.id === updatedData.id
          ? {
              ...m,
              title: updatedData.mealName,
              day: updatedData.selectedDay,
              category: updatedData.mealTime,
              member: updatedData.member,
              memberId: updatedData.memberId,
              notes: updatedData.notes,
              selected: updatedData.selected ?? m.selected,
            }
          : m,
      ),
    );
    if (updatedData.id && /^\d+$/.test(String(updatedData.id))) {
      try {
        await domainService.updateMeal(updatedData.id, {
          title: updatedData.mealName,
          day: updatedData.selectedDay,
          category: updatedData.mealTime,
          notes: updatedData.notes,
          selected: updatedData.selected,
          member_id: updatedData.memberId,
        });
      } catch (e) {
        if (previous) {
          setMeals(prev => prev.map(m => (m.id === previous.id ? previous : m)));
        }
        showSaveError('Meal Not Updated', e);
      }
    }
  };

  return (
    <MealContext.Provider
      value={{ meals, addMeal, deleteMeal, updateMeal, toggleMeal, refreshMeals }}
    >
      {children}
    </MealContext.Provider>
  );
};

export const useMeals = () => {
  const ctx = useContext(MealContext);
  if (!ctx) throw new Error('useMeals must be used within MealProvider');
  return ctx;
};
