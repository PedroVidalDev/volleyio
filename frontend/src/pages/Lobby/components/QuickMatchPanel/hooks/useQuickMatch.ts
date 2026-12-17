import type { TeamSize } from '@volleyio/shared';

import { cancelQuickMatch, searchQuickMatch } from '@/colyseus/social';
import { useSocialStore } from '@/colyseus/socialStore';
import { useAuthContext } from '@/contexts/AuthContext';

import { partyHasGuest } from '../../../helpers';
import { quickMatchBlocker, quickMatchSubtitle } from '../helpers';

export function useQuickMatch(teamSize: TeamSize) {
  const { user, guest } = useAuthContext();
  const status = useSocialStore((state) => state.status);
  const party = useSocialStore((state) => state.party);
  const queue = useSocialStore((state) => state.queue);
  const blocker = quickMatchBlocker(status, party, (user ?? guest)?.id ?? '', teamSize);
  const withGuest = partyHasGuest(party);

  return {
    queue,
    blocked: blocker !== '',
    subtitle: blocker || quickMatchSubtitle(party, teamSize, guest !== null || withGuest),
    /** An account playing with a guest: the match it expects to be ranked is not. */
    friendlyWarning: user !== null && withGuest,
    search: () => searchQuickMatch(teamSize),
    cancel: cancelQuickMatch,
  };
}
