import { useCallback, useMemo, useState } from 'react';

import { hasSeenTutorial, markTutorialSeen } from '@/storage/tutorial';

import { TutorialContext } from '.';
import type { TutorialContextValue, TutorialProviderProps } from './types';

/** The how-to-play tutorial: open on the first lobby visit (account or guest), then on request. */
export const TutorialProvider = ({ children }: TutorialProviderProps) => {
  const [open, setOpen] = useState(() => !hasSeenTutorial());

  const openTutorial = useCallback(() => setOpen(true), []);
  const closeTutorial = useCallback(() => {
    markTutorialSeen();
    setOpen(false);
  }, []);

  const value = useMemo<TutorialContextValue>(
    () => ({ open, openTutorial, closeTutorial }),
    [open, openTutorial, closeTutorial],
  );
  return <TutorialContext.Provider value={value}>{children}</TutorialContext.Provider>;
};
