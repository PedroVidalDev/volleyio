import type { RematchMode } from '../../types';

export interface MatchOverOverlayProps {
  /** Guests of a private room wait for the host; quick matches have no rematch. */
  rematch: RematchMode;
  /** Quick match: shows the PDL the match was worth. */
  ranked: boolean;
  onPlayAgain: () => void;
  onExit: () => void;
}
