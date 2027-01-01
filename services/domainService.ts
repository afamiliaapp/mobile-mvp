import { apiRequest } from './api';

// --- Events ---
export async function getEvents() {
  return apiRequest<any[]>('/events/');
}

export async function createEvent(payload: {
  name: string;
  description?: string;
  date: string;
  time?: string;
  end_time?: string;
  category: string;
}) {
  return apiRequest('/events/', { method: 'POST', body: payload });
}

export async function updateEvent(
  id: number | string,
  payload: {
    name?: string;
    description?: string;
    date?: string;
    time?: string;
    category?: string;
  },
) {
  return apiRequest(`/events/${id}`, { method: 'PUT', body: payload });
}

export async function deleteEvent(id: number | string) {
  return apiRequest<void>(`/events/${id}`, { method: 'DELETE' });
}

// --- Chores ---
export async function getChores() {
  return apiRequest<any[]>('/chores/');
}

export async function createChore(payload: {
  title: string;
  description?: string;
  assignee_ids?: number[];
  due_date?: string | null;
  due_time?: string | null;
  status?: string;
  points_reward?: number;
}) {
  return apiRequest('/chores/', { method: 'POST', body: payload });
}

export async function updateChore(id: number | string, payload: any) {
  return apiRequest(`/chores/${id}`, { method: 'PUT', body: payload });
}

export async function toggleChore(id: number | string) {
  return apiRequest(`/chores/${id}/toggle`, { method: 'PATCH' });
}

/** Award the points of a chore that is waiting for a parent. */
export async function approveChore(id: number | string) {
  return apiRequest(`/chores/${id}/approve`, { method: 'POST' });
}

export async function deleteChore(id: number | string) {
  return apiRequest<void>(`/chores/${id}`, { method: 'DELETE' });
}

// --- Meals ---
export async function getMeals() {
  return apiRequest<any[]>('/meals/');
}

export async function createMeal(payload: {
  title: string;
  category: string;
  day: string;
  selected?: boolean;
  member_id?: number | null;
  notes?: string | null;
}) {
  return apiRequest('/meals/', { method: 'POST', body: payload });
}

export async function updateMeal(id: number | string, payload: any) {
  return apiRequest(`/meals/${id}`, { method: 'PUT', body: payload });
}

export async function toggleMeal(id: number | string) {
  return apiRequest(`/meals/${id}/toggle`, { method: 'PATCH' });
}

export async function deleteMeal(id: number | string) {
  return apiRequest<void>(`/meals/${id}`, { method: 'DELETE' });
}

// --- Budgets & Expenses ---
export async function getBudgets() {
  return apiRequest<any[]>('/budgets/');
}

export async function createBudget(payload: { name: string; total_limit: number }) {
  return apiRequest('/budgets/', { method: 'POST', body: payload });
}

export async function updateBudget(id: number | string, payload: { name: string; total_limit: number }) {
  return apiRequest(`/budgets/${id}`, { method: 'PUT', body: payload });
}

export async function deleteBudget(id: number | string) {
  return apiRequest<void>(`/budgets/${id}`, { method: 'DELETE' });
}

export async function getExpenses(budgetId: number | string) {
  return apiRequest<any[]>(`/budgets/${budgetId}/expenses`);
}

export async function createExpense(
  budgetId: number | string,
  payload: {
    name: string;
    amount: number;
    expense_date: string;
    category?: string;
    details?: string;
    expense_time?: string;
    paid_by?: number;
  },
) {
  return apiRequest(`/budgets/${budgetId}/expenses`, { method: 'POST', body: payload });
}

export async function updateExpense(
  budgetId: number | string,
  expenseId: number | string,
  payload: {
    name: string;
    amount: number;
    expense_date: string;
    category?: string;
    details?: string;
    expense_time?: string;
    paid_by?: number;
  },
) {
  return apiRequest(`/budgets/${budgetId}/expenses/${expenseId}`, { method: 'PUT', body: payload });
}

export async function deleteExpense(budgetId: number | string, expenseId: number | string) {
  return apiRequest<void>(`/budgets/${budgetId}/expenses/${expenseId}`, { method: 'DELETE' });
}

// --- Albums & Photos ---
export async function getAlbums() {
  return apiRequest<any[]>('/albums/');
}

export async function createAlbum(payload: { name: string; description?: string }) {
  return apiRequest('/albums/', { method: 'POST', body: payload });
}

export async function renameAlbum(albumId: number | string, name: string) {
  return apiRequest(`/albums/${albumId}`, { method: 'PUT', body: { name } });
}

export async function uploadAlbumPhoto(
  albumId: number | string,
  file: { uri: string; name?: string; type?: string },
) {
  const formData = new FormData();
  formData.append('file', {
    uri: file.uri,
    name: file.name || 'photo.jpg',
    type: file.type || 'image/jpeg',
  } as any);
  return apiRequest(`/albums/${albumId}/photos`, {
    method: 'POST',
    body: formData,
  });
}

export async function deleteAlbum(albumId: number | string) {
  return apiRequest<void>(`/albums/${albumId}`, { method: 'DELETE' });
}

export async function deleteAlbumPhoto(albumId: number | string, photoId: number | string) {
  return apiRequest<void>(`/albums/${albumId}/photos/${photoId}`, { method: 'DELETE' });
}

// --- Subscriptions ---
export async function verifySubscription(payload: { reference: string; plan?: string }) {
  return apiRequest('/subscriptions/verify', { method: 'POST', body: payload });
}

export interface CurrentPlan {
  plan_type: 'free' | 'premium_monthly' | 'premium_yearly';
  expires_at: string | null;
  /** Null while payments are not set up. */
  paystack_public_key: string | null;
}

export async function getCurrentPlan() {
  return apiRequest<CurrentPlan>('/subscriptions/current');
}
