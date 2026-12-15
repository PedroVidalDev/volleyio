import type { TeamSize } from '@volleyio/shared';

import { cancelQuickMatch, searchQuickMatch } from '@/colyseus/social';
import { useSocialStore } from '@/colyseus/socialStore';
import { useAuthContext } from '@/contexts/AuthContext';

import { quickMatchBlocker, quickMatchSubtitle } from '../helpers';

export function useQuickMatch(teamSize: TeamSize) {
  const { user } = useAuthContext();
  const status = useSocialStore((state) => state.status);
  const party = useSocialStore((state) => state.party);
  const queue = useSocialStore((state) => state.queue);
  const blocker = quickMatchBlocker(status, party, user?.id ?? '', teamSize);

  return {
    queue,
    blocked: blocker !== '',
    subtitle: blocker || quickMatchSubtitle(party, teamSize),
    search: () => searchQuickMatch(teamSize),
    cancel: cancelQuickMatch,
  };
}
