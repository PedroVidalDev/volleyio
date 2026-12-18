import type { ReactNode } from 'react';

export interface TutorialContextValue {
  /** Open until this browser has answered the tutorial invitation once; the lobby shows it while open. */
  inviteOpen: boolean;
  /** Closes the invitation (to start the tutorial or not) and remembers it, so it no longer opens. */
  dismissInvite(): void;
}

export interface TutorialProviderProps {
  children: ReactNode;
}
