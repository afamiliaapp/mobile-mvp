import { apiRequest } from './api';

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

// --- Support ---
export async function getSupportMessages() {
  return apiRequest<any[]>('/support/messages');
}

export async function sendSupportMessage(payload: { content: string; media_url?: string }) {
  return apiRequest('/support/messages', {
    method: 'POST',
    body: payload,
  });
}
