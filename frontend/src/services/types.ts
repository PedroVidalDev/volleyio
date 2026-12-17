export interface User {
  id: string;
  name: string;
  email: string;
  /** 6-digit code friends use to find this player. */
  friendCode: string;
  /** Ranked ladder position (see rankFromPoints in @volleyio/shared). */
  rankPoints: number;
  createdAt: string;
}

/** Another player as friends see them (no e-mail). */
export interface Friend {
  id: string;
  name: string;
  friendCode: string;
  rankPoints: number;
}

export interface FriendRequest {
  id: string;
  user: Friend;
  createdAt: string;
}

export interface FriendsOverview {
  friends: Friend[];
  /** Requests other players sent me. */
  incoming: FriendRequest[];
  /** Requests I sent that are still pending. */
  outgoing: FriendRequest[];
}

/** "accepted" when the other player had already sent me a request. */
export type FriendRequestResult = 'sent' | 'accepted';

export interface Session {
  token: string;
  user: User;
}

/** Player without an account: only a name, for a day (no rank, friends or private rooms). */
export interface Guest {
  id: string;
  name: string;
}

export interface GuestSession {
  token: string;
  guest: Guest;
}
