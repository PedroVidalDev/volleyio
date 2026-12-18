import { createContext, useContext } from 'react';

import type { TutorialContextValue } from './types';

export const TutorialContext = createContext<TutorialContextValue | null>(null);

export function useTutorialContext(): TutorialContextValue {
  const context = useContext(TutorialContext);
  if (!context) throw new Error('useTutorialContext must be used inside <TutorialProvider>.');
  return context;
}
