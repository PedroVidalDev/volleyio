import { useEffect, useState } from 'react';

import { useSocialStore } from '@/colyseus/socialStore';
import { acceptFriendRequest, getFriends, removeFriend, removeFriendRequest } from '@/services/friends';
import type { FriendsOverview } from '@/services/types';
import { describeApiError } from '@/utils/apiErrors';

const EMPTY_OVERVIEW: FriendsOverview = { friends: [], incoming: [], outgoing: [] };

/** Friends and requests from the REST API, reloaded after each action and when the server says they changed. */
export function useFriends() {
  const friendsVersion = useSocialStore((state) => state.friendsVersion);
  const [overview, setOverview] = useState<FriendsOverview>(EMPTY_OVERVIEW);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getFriends().then(
      (data) => {
        if (cancelled) return;
        setOverview(data);
        setLoaded(true);
      },
      (reason: unknown) => {
        if (!cancelled) setError(describeApiError(reason).message);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [friendsVersion, reloadKey]);

  const reload = () => setReloadKey((key) => key + 1);

  const run = async (id: string, action: () => Promise<void>) => {
    setBusyId(id);
    setError('');
    try {
      await action();
    } catch (reason) {
      setError(describeApiError(reason).message);
    }
    setBusyId('');
    reload();
  };

  return {
    overview,
    loaded,
    error,
    busyId,
    reload,
    accept: (requestId: string) => void run(requestId, () => acceptFriendRequest(requestId)),
    removeRequest: (requestId: string) => void run(requestId, () => removeFriendRequest(requestId)),
    remove: (friendId: string) => void run(friendId, () => removeFriend(friendId)),
  };
}
