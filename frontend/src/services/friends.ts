import { request } from './client';
import type { FriendRequestResult, FriendsOverview } from './types';

export function getFriends(): Promise<FriendsOverview> {
  return request<FriendsOverview>('/friends');
}

export async function sendFriendRequest(code: string): Promise<FriendRequestResult> {
  return (await request<{ result: FriendRequestResult }>('/friends/requests', { method: 'POST', body: { code } }))
    .result;
}

export async function acceptFriendRequest(requestId: string): Promise<void> {
  await request(`/friends/requests/${encodeURIComponent(requestId)}/accept`, { method: 'POST' });
}

/** Declines a request I received or cancels one I sent. */
export async function removeFriendRequest(requestId: string): Promise<void> {
  await request(`/friends/requests/${encodeURIComponent(requestId)}`, { method: 'DELETE' });
}

export async function removeFriend(friendId: string): Promise<void> {
  await request(`/friends/${encodeURIComponent(friendId)}`, { method: 'DELETE' });
}
