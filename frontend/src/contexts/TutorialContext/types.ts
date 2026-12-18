import type { ReactNode } from 'react';

export interface TutorialContextValue {
  /** Starts open until this browser has seen the tutorial once; the lobby shows it while open. */
  open: boolean;
  openTutorial(): void;
  /** Closes it and remembers it was seen, so it no longer opens by itself. */
  closeTutorial(): void;
}

export interface TutorialProviderProps {
  children: ReactNode;
}
