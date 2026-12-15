import type { Friend } from '@/services/types';

/** Party situation of a friend, from the local player's point of view. */
export type FriendPartyState = 'member' | 'invited' | 'invitable' | 'none';

export interface FriendRowProps {
  friend: Friend;
  online: boolean;
  partyState: FriendPartyState;
  busy: boolean;
  onInvite: () => void;
  onRemove: () => void;
}
