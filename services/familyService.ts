import { apiRequest } from './api';
import { UserProfile } from './authService';

export interface FamilyMemberItem {
  id: number;
  user_id: number;
  space_id: number;
  role: string;
  display_name?: string | null;
  birthdate?: string | null;
  passport?: string | null;
  joined_at: string;
  user?: UserProfile | null;
}

export interface FamilySpaceItem {
  id: number;
  name: string;
  family_size: number;
  priorities?: string | null;
  created_at: string;
  members: FamilyMemberItem[];
}

export async function getSpace(): Promise<FamilySpaceItem> {
  return apiRequest<FamilySpaceItem>('/family/space');
}

export async function renameSpace(name: string): Promise<FamilySpaceItem> {
  return apiRequest<FamilySpaceItem>('/family/space', {
    method: 'PUT',
    body: { name },
  });
}

export async function getMembers(): Promise<FamilyMemberItem[]> {
  return apiRequest<FamilyMemberItem[]>('/family/members');
}

export async function inviteMember(payload: {
  type: 'email' | 'username';
  value: string;
  role?: string;
  display_name?: string;
  birthdate?: string;
}) {
  return apiRequest('/family/invite', {
    method: 'POST',
    body: {
      type: payload.type,
      value: payload.value,
      role: payload.role || 'member',
      display_name: payload.display_name,
      birthdate: payload.birthdate,
    },
  });
}

export async function getMyInvites() {
  return apiRequest<
    { id: number; space_name?: string | null; inviter_name?: string | null }[]
  >('/family/invites');
}

export async function acceptInvite(id: number, leaveCurrent: boolean) {
  return apiRequest(`/family/invites/${id}/accept`, {
    method: 'POST',
    body: { leave_current: leaveCurrent },
  });
}

export async function declineInvite(id: number) {
  return apiRequest(`/family/invites/${id}/decline`, { method: 'POST' });
}

export async function inspectInviteLink(token: string) {
  return apiRequest<{ space_name: string; inviter_name?: string | null }>(
    `/family/invites/link/${encodeURIComponent(token)}`,
  );
}

export async function joinWithLink(token: string, leaveCurrent: boolean) {
  return apiRequest(`/family/invites/link/${encodeURIComponent(token)}/join`, {
    method: 'POST',
    body: { leave_current: leaveCurrent },
  });
}

export async function updateMemberRole(memberId: number, role: string): Promise<FamilyMemberItem> {
  return apiRequest<FamilyMemberItem>(
    `/family/members/${memberId}/role?role=${encodeURIComponent(role)}`,
    { method: 'PUT' },
  );
}

export async function updateMember(
  memberId: number,
  payload: {
    role?: string;
    display_name?: string;
    birthdate?: string;
    passport?: string;
  },
): Promise<FamilyMemberItem> {
  return apiRequest<FamilyMemberItem>(`/family/members/${memberId}`, {
    method: 'PUT',
    body: payload,
  });
}

export async function deleteMember(memberId: number): Promise<void> {
  return apiRequest<void>(`/family/members/${memberId}`, {
    method: 'DELETE',
  });
}

export async function createInviteLink(payload: {
  role?: string;
  expires_in_days?: number;
  max_uses?: number;
} = {}) {
  return apiRequest<{
    id: number;
    space_id: number;
    token: string;
    role: string;
    expires_at: string;
    max_uses?: number | null;
    use_count: number;
    created_at: string;
  }>('/family/invites/link', {
    method: 'POST',
    body: {
      role: payload.role || 'member',
      expires_in_days: payload.expires_in_days ?? 7,
      max_uses: payload.max_uses,
    },
  });
}

export async function listInviteLinks() {
  return apiRequest<any[]>('/family/invites/links');
}

export async function revokeInviteLink(token: string): Promise<void> {
  return apiRequest<void>(`/family/invites/link/${encodeURIComponent(token)}`, {
    method: 'DELETE',
  });
}
