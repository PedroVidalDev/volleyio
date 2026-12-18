import type { MatchMode, MatchStakes } from '../../types';

import type { AudioSettingsPanelProps } from '@/components/AudioSettingsPanel/types';

export interface PauseMenuProps {
  audioSettings: AudioSettingsPanelProps['settings'];
  onAudioChange: AudioSettingsPanelProps['onChange'];
  mode: MatchMode;
  stakes: MatchStakes | undefined;
  /** True before the player clicked "Jogar" for the first time. */
  firstTime: boolean;
  onResume: () => void;
  onResetPoint: () => void;
  onRestart: () => void;
  /** Tutorial: counts the current step as done. */
  onSkipTutorialStep: () => void;
  onExit: () => void;
}
