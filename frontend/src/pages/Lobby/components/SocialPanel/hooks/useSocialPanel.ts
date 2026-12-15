import { connectSocial, inviteToParty, kickFromParty, leaveParty } from '@/colyseus/social';
import { useSocialStore } from '@/colyseus/socialStore';
import { useAuthContext } from '@/contexts/AuthContext';

import { buildFriendList } from '../helpers';
import { useFriends } from './useFriends';

/** Friends (REST) merged with live presence and party state (social room). */
export function useSocialPanel() {
  const { user } = useAuthContext();
  const userId = user?.id ?? '';
  const friends = useFriends();
  const status = useSocialStore((state) => state.status);
  const onlineIds = useSocialStore((state) => state.onlineFriendIds);
  const party = useSocialStore((state) => state.party);
  const list = buildFriendList(friends.overview.friends, onlineIds, party, userId, status === 'online');

  return {
    friendCode: user?.friendCode ?? '',
    userId,
    status,
    party,
    list,
    onlineCount: list.filter((item) => item.online).length,
    friends,
    invite: inviteToParty,
    kick: kickFromParty,
    leaveParty,
    reconnect: connectSocial,
  };
}
