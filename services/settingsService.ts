import { apiRequest } from './api';

export interface FamilySettings {
  children_view_finance: boolean;
  guests_view_photos: boolean;
  relatives_upload_photos: boolean;
  children_complete_chores: boolean;
  approve_points: boolean;
  show_birthdays: boolean;
  show_relationships: boolean;
}

export interface UserSettings {
  push_notifications: boolean;
  email_notifications: boolean;
  /** Local "HH:MM" times; both are null when quiet hours are off. */
  quiet_start: string | null;
  quiet_end: string | null;
  utc_offset_minutes: number;
}

export async function getFamilySettings() {
  return apiRequest<FamilySettings & { can_edit: boolean }>('/family/settings');
}

export async function saveFamilySettings(changes: Partial<FamilySettings>) {
  return apiRequest<FamilySettings & { can_edit: boolean }>(
    '/family/settings',
    { method: 'PUT', body: changes },
  );
}

export async function getMySettings() {
  return apiRequest<UserSettings>('/users/me/settings');
}

export async function saveMySettings(changes: Partial<UserSettings>) {
  return apiRequest<UserSettings>('/users/me/settings', {
    method: 'PUT',
    body: changes,
  });
}
