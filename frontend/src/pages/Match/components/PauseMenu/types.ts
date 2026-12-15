import type { MatchMode } from '../../types';

export interface PauseMenuProps {
  mode: MatchMode;
  /** True before the player clicked "Jogar" for the first time. */
  firstTime: boolean;
  onResume: () => void;
  onResetPoint: () => void;
  onRestart: () => void;
  onExit: () => void;
}
