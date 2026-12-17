import type { MatchStakes, RematchMode } from '../../types';

export interface MatchOverOverlayProps {
  /** Players of a private room wait for its host; quick matches have no rematch. */
  rematch: RematchMode;
  /** Ranked quick match: shows the PDL it was worth. Friendly: says nobody won or lost any. */
  stakes: MatchStakes | undefined;
  onPlayAgain: () => void;
  onExit: () => void;
}
