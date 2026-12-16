import type { TeamSize } from '@volleyio/shared';

export interface TrainingPanelProps {
  teamSize: TeamSize;
  onTeamSizeChange: (size: TeamSize) => void;
  onBack: () => void;
  onPlay: () => void;
}
