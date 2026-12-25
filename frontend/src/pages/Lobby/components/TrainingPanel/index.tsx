import type { TeamSize } from '@volleyio/shared';
import { Bot, Keyboard, Play } from 'lucide-react';

import { Button } from '@/components/Button';
import { ControlsList } from '@/components/ControlsList';
import { SegmentedControl } from '@/components/SegmentedControl';
import { TEAM_SIZE_OPTIONS } from '@/utils/teamSize';

import { trainingSubtitle } from '../../helpers';
import { StepHeader } from '../StepHeader';
import { TRAINING_ICON_CLASS } from './consts';
import type { TrainingPanelProps } from './types';

/** "Treino com Bots" step of the lobby card: format, controls and the button that starts the match. */
export const TrainingPanel = ({ teamSize, onTeamSizeChange, onBack, onPlay }: TrainingPanelProps) => (
  <>
    <StepHeader
      icon={Bot}
      iconClassName={TRAINING_ICON_CLASS}
      title="Treino com Bots"
      subtitle={trainingSubtitle(teamSize)}
      onBack={onBack}
    />
    <div className="flex items-center justify-between gap-4">
      <span className="eyebrow">Formato</span>
      <SegmentedControl<TeamSize>
        label="Formato do treino"
        options={TEAM_SIZE_OPTIONS}
        value={teamSize}
        onChange={onTeamSizeChange}
        className="w-56"
      />
    </div>
    <section className="rounded-2xl bg-mist p-4">
      <h3 className="eyebrow mb-3 flex items-center gap-2">
        <Keyboard className="h-4 w-4" /> Controles
      </h3>
      <ControlsList />
      <p className="mt-3 text-xs text-ink/60">Dicas de força, saque e bloqueio ficam no menu do jogo (ESC).</p>
    </section>
    <Button size="lg" onClick={onPlay}>
      <Play className="fill-current" /> Jogar
    </Button>
  </>
);
