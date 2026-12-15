/** Another player as seen in the friends list (no e-mail: friends only see public data). */
export interface FriendDto {
  id: string;
  name: string;
  friendCode: string;
}

export interface FriendRequestViewDto {
  id: string;
  user: FriendDto;
  createdAt: string;
}

export interface FriendsOverviewDto {
  friends: FriendDto[];
  /** Requests other players sent to me. */
  incoming: FriendRequestViewDto[];
  /** Requests I sent that are still pending. */
  outgoing: FriendRequestViewDto[];
}

export type FriendRequestResult = 'sent' | 'accepted';
