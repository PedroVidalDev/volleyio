import type { RematchMode } from '../../types';

export interface MatchOverOverlayProps {
  /** Guests of a private room wait for the host; quick matches have no rematch. */
  rematch: RematchMode;
  onPlayAgain: () => void;
  onExit: () => void;
}
