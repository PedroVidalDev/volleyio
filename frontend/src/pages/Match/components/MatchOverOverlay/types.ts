export interface MatchOverOverlayProps {
  /** False for guests of a private room: only the host starts the rematch. */
  canPlayAgain: boolean;
  onPlayAgain: () => void;
  onExit: () => void;
}
