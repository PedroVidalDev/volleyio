import type { PartyInviteView, PartyView, QueueView } from '@volleyio/shared';
import { create } from 'zustand';

/** "replaced": the same account connected from another tab, which now owns the social session. */
export type SocialStatus = 'offline' | 'connecting' | 'online' | 'replaced';

/** Where the server asked this player to go: a quick match found, or the party leader's private room. */
export interface SocialDestination {
  kind: 'quick' | 'room';
  id: string;
  /** Local time it arrived: a destination is only followed while fresh. */
  at: number;
}

export interface SocialNotice {
  id: number;
  text: string;
}

export interface SocialState {
  status: SocialStatus;
  onlineFriendIds: string[];
  party: PartyView | null;
  invites: PartyInviteView[];
  queue: QueueView | null;
  destination: SocialDestination | null;
  notices: SocialNotice[];
  /** Bumped when the server says my friends or friend requests changed. */
  friendsVersion: number;
}

export const INITIAL_SOCIAL_STATE: SocialState = {
  status: 'offline',
  onlineFriendIds: [],
  party: null,
  invites: [],
  queue: null,
  destination: null,
  notices: [],
  friendsVersion: 0,
};

/** Written only by colyseus/social.ts when a social message arrives; read by the lobby UI. */
export const useSocialStore = create<SocialState>(() => INITIAL_SOCIAL_STATE);
