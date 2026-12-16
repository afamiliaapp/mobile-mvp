import React, { createContext, useContext, useEffect, useState } from 'react';
import { AuthContext } from '../App';
import * as domainService from '../services/domainService';

export interface MealItemType {
  id: string;
  title: string;
  category: string;
  day: string;
  selected: boolean;
  member: string;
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
      });
      setMeals(prev =>
        prev.map(m => (m.id === tempId ? mapBackendMeal(created) : m)),
      );
    } catch (e) {
      console.error('Failed to create meal', e);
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
        console.error('Failed to toggle meal', e);
      }
    }
  };

  const deleteMeal = async (id: string) => {
    setMeals(prev => prev.filter(m => m.id !== id));
    if (/^\d+$/.test(id)) {
      try {
        await domainService.deleteMeal(id);
      } catch (e) {
        console.error('Failed to delete meal', e);
      }
    }
  };

  const updateMeal = async (updatedData: any) => {
    setMeals(prev =>
      prev.map(m =>
        m.id === updatedData.id
          ? {
              ...m,
              title: updatedData.mealName,
              day: updatedData.selectedDay,
              category: updatedData.mealTime,
              member: updatedData.member,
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
        });
      } catch (e) {
        console.error('Failed to update meal', e);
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
