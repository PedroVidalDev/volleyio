import { MAX_PARTY_SIZE, type PartyView } from '@volleyio/shared';

import type { Friend } from '@/services/types';

import type { FriendPartyState } from './components/FriendRow/types';
import type { FriendListItem } from './types';

function partyState(friend: Friend, online: boolean, party: PartyView | null, userId: string): FriendPartyState {
  if (party?.members.some((member) => member.id === friend.id)) return 'member';
  if (party?.invited.some((invited) => invited.id === friend.id)) return 'invited';
  const isLeader = !party || party.leaderId === userId;
  const full = party !== null && party.members.length + party.invited.length >= MAX_PARTY_SIZE;
  return online && isLeader && !full ? 'invitable' : 'none';
}

/** Online friends first, then by name. */
export function buildFriendList(
  friends: Friend[],
  onlineIds: string[],
  party: PartyView | null,
  userId: string,
  socialOnline: boolean,
): FriendListItem[] {
  return friends
    .map((friend) => {
      const online = onlineIds.includes(friend.id);
      const state = partyState(friend, online, party, userId);
      return { friend, online, partyState: state === 'invitable' && !socialOnline ? 'none' : state };
    })
    .sort((a, b) => Number(b.online) - Number(a.online) || a.friend.name.localeCompare(b.friend.name));
}
