import type { FriendPartyState } from './types';

export const PARTY_STATE_LABEL: Partial<Record<FriendPartyState, string>> = {
  member: 'Na party',
  invited: 'Convidado',
};
