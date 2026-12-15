import { Radar, X, Zap } from 'lucide-react';

import { Button } from '@/components/Button';
import { teamSizeLabel } from '@/utils/teamSize';

import { ModeButton } from '../ModeButton';
import { formatWait } from './helpers';
import { useQuickMatch } from './hooks/useQuickMatch';
import type { QuickMatchPanelProps } from './types';

/** Search a match with other online players (the party goes together), or the running search. */
export const QuickMatchPanel = ({ teamSize }: QuickMatchPanelProps) => {
  const { queue, blocked, subtitle, search, cancel } = useQuickMatch(teamSize);

  if (!queue) {
    return (
      <ModeButton
        tone="primary"
        icon={Zap}
        title="Partida rápida"
        subtitle={subtitle}
        onClick={search}
        disabled={blocked}
      />
    );
  }
  return (
    <div
      role="status"
      className="flex animate-pop items-center gap-4 rounded-2xl bg-ink p-3 pr-3.5 text-white shadow-lg"
    >
      <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent text-ink">
        <span className="absolute inset-0 animate-ping rounded-xl bg-accent/50 motion-reduce:animate-none" />
        <Radar className="relative h-6 w-6" strokeWidth={2.2} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg leading-tight font-semibold">
          Buscando {teamSizeLabel(queue.teamSize)}…{' '}
          <span className="tabular-nums">{formatWait(queue.waitedSeconds)}</span>
        </span>
        <span className="block text-sm text-white/75">
          {queue.searching} {queue.searching === 1 ? 'jogador' : 'jogadores'} na fila · bots completam o que faltar
        </span>
      </span>
      <Button variant="secondary" size="sm" onClick={cancel}>
        <X /> Cancelar
      </Button>
    </div>
  );
};
