import { apiRequest } from './api';
import type { PickedPhoto } from '../utils/photos';

function buildQuery(params: Record<string, string | number | undefined>): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) {
      parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
    }
  }
  return parts.join('&');
}

// --- Notifications ---
export async function getNotifications(limit = 20, beforeId?: number) {
  const query = buildQuery({ limit, before_id: beforeId });
  return apiRequest<{ items: any[]; unread_count: number }>(
    `/notifications/?${query}`,
  );
}

export async function getUnreadCount() {
  return apiRequest<{ unread_count: number }>('/notifications/unread-count');
}

export async function markNotificationRead(id: number | string) {
  return apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
}

export async function markAllNotificationsRead() {
  return apiRequest('/notifications/read-all', { method: 'PATCH' });
}

// --- Rewards ---
export async function getRewardsSummary() {
  return apiRequest<{
    family_points: number;
    user_points: number;
    current_tier: any;
    next_tier: any;
    points_to_next_tier: number;
  }>('/rewards/summary');
}

export async function getRewardActivities(limit = 20, beforeId?: number) {
  const query = buildQuery({ limit, before_id: beforeId });
  return apiRequest<any[]>(`/rewards/activities?${query}`);
}

export async function getRewardTiers() {
  return apiRequest<any[]>('/rewards/tiers');
}

export async function getBadges() {
  return apiRequest<any[]>('/rewards/badges');
}

export async function claimBadge(badgeId: number) {
  return apiRequest('/rewards/claim', {
    method: 'POST',
    body: { badge_id: badgeId },
  });
}

// --- Chat ---
export async function getChatChannels() {
  return apiRequest<any[]>('/chat/channels');
}

export async function createChatChannel(payload: {
  name: string;
  member_ids?: number[];
  is_direct?: boolean;
}) {
  return apiRequest('/chat/channels', {
    method: 'POST',
    body: {
      name: payload.name,
      member_ids: payload.member_ids || [],
      is_direct: payload.is_direct ?? false,
    },
  });
}

export async function getChatMessages(
  channelId: number | string,
  options: { limit?: number; beforeId?: number; afterId?: number } = {},
) {
  const query = buildQuery({
    limit: options.limit ?? 30,
    before_id: options.beforeId,
    after_id: options.afterId,
  });
  return apiRequest<any[]>(
    `/chat/channels/${channelId}/messages?${query}`,
  );
}

export async function sendChatMessage(
  channelId: number | string,
  payload: { content: string; media_url?: string },
) {
  return apiRequest(`/chat/channels/${channelId}/messages`, {
    method: 'POST',
    body: payload,
  });
}

export async function markChatChannelRead(channelId: number | string, messageId?: number) {
  return apiRequest(`/chat/channels/${channelId}/read`, {
    method: 'PATCH',
    body: messageId !== undefined ? { message_id: messageId } : {},
  });
}

export async function getChatChannel(channelId: number | string) {
  return apiRequest(`/chat/channels/${channelId}`);
}

export async function updateChatChannel(
  channelId: number | string,
  payload: { name?: string; image_url?: string },
) {
  return apiRequest(`/chat/channels/${channelId}`, { method: 'PUT', body: payload });
}

export async function addChatMembers(channelId: number | string, userIds: number[]) {
  return apiRequest(`/chat/channels/${channelId}/members`, {
    method: 'POST',
    body: { user_ids: userIds },
  });
}

/** Removes someone from a group; your own id leaves it. */
export async function removeChatMember(channelId: number | string, userId: number) {
  return apiRequest<void>(`/chat/channels/${channelId}/members/${userId}`, {
    method: 'DELETE',
  });
}

/** Stores a photo on the server and returns its address there. */
export async function uploadPhoto(photo: PickedPhoto): Promise<string> {
  const formData = new FormData();
  formData.append('file', {
    uri: photo.uri,
    name: photo.fileName,
    type: photo.type,
  } as any);
  const saved = await apiRequest('/uploads/', { method: 'POST', body: formData });
  return saved.url;
}

// --- Support ---
export async function getSupportMessages() {
  return apiRequest<any[]>('/support/messages');
}

export type SupportTicket = {
  id: number;
  title: string;
  status: 'open' | 'closed';
  created_at: string;
  updated_at: string;
};

export async function getSupportTickets() {
  return apiRequest<SupportTicket[]>('/support/tickets');
}

export async function getTicketMessages(ticketId: number) {
  return apiRequest<any[]>(`/support/tickets/${ticketId}/messages`);
}

export async function sendSupportMessage(payload: { content: string; media_url?: string }) {
  return apiRequest('/support/messages', {
    method: 'POST',
    body: payload,
  });
}
