import type { TeamSize } from '../constants/match.js';

/**
 * One social room per server: presence of friends, parties, party invites and the quick-match
 * queue. Clients stay connected to it while they navigate (lobby, waiting room, match).
 */
export const SOCIAL_ROOM_NAME = 'social';
/** A party always fits in one team. */
export const MAX_PARTY_SIZE = 4;
/** Close code sent to an older connection when the same account connects again (another tab). */
export const SOCIAL_REPLACED_CLOSE_CODE = 4001;

export const SocialClientMessage = {
  /** Leader (or a solo player, who becomes leader) invites an online friend. */
  PartyInvite: 'party:invite',
  PartyRespond: 'party:respond',
  PartyLeave: 'party:leave',
  /** Leader only. */
  PartyKick: 'party:kick',
  /** Leader only: the other members follow the leader into a private room. */
  PartyFollow: 'party:follow',
  /** Solo player or party leader: search a quick match in a format. */
  QueueJoin: 'queue:join',
  QueueLeave: 'queue:leave',
} as const;

export const SocialServerMessage = {
  /** Ids of my friends that are online right now. */
  Presence: 'social:presence',
  /** My friend list or requests changed: reload them. */
  FriendsChanged: 'social:friendsChanged',
  /** PartyView, or null when not in a party. */
  Party: 'party:state',
  /** Every pending party invite sent to me. */
  Invites: 'party:invites',
  /** Follow the party leader into a private room. */
  Follow: 'party:follow',
  /** QueueView, or null when not searching. */
  Queue: 'queue:state',
  /** Quick match found: join this room. */
  Matched: 'queue:matched',
  /** Short message for the player (invite declined, party full...). */
  Notice: 'social:notice',
} as const;

export interface SocialPlayer {
  id: string;
  name: string;
}

export interface PartyView {
  id: string;
  leaderId: string;
  members: SocialPlayer[];
  /** Friends invited and not answered yet. */
  invited: SocialPlayer[];
}

export interface PartyInviteView {
  id: string;
  from: SocialPlayer;
  partySize: number;
}

export interface QueueView {
  teamSize: TeamSize;
  /** Seconds since the search started (the server refreshes this view every second). */
  waitedSeconds: number;
  /** Players searching this format right now (including you). */
  searching: number;
}

export interface PartyInvitePayload {
  userId: string;
}
export interface PartyRespondPayload {
  inviteId: string;
  accept: boolean;
}
export interface PartyKickPayload {
  userId: string;
}
export interface PartyFollowPayload {
  code: string;
}
export interface QueueJoinPayload {
  teamSize: TeamSize;
}
export interface MatchedPayload {
  roomId: string;
}
