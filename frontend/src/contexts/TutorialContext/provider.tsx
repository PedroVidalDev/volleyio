import { useCallback, useMemo, useState } from 'react';

import { hasSeenTutorial, markTutorialSeen } from '@/storage/tutorial';

import { TutorialContext } from '.';
import type { TutorialContextValue, TutorialProviderProps } from './types';

/** The invitation to the interactive tutorial: open on the first lobby visit (account or guest) only. */
export const TutorialProvider = ({ children }: TutorialProviderProps) => {
  const [inviteOpen, setInviteOpen] = useState(() => !hasSeenTutorial());

  const dismissInvite = useCallback(() => {
    markTutorialSeen();
    setInviteOpen(false);
  }, []);

  const value = useMemo<TutorialContextValue>(() => ({ inviteOpen, dismissInvite }), [inviteOpen, dismissInvite]);
  return <TutorialContext.Provider value={value}>{children}</TutorialContext.Provider>;
};
