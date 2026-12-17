import { Handshake, Radar, X, Zap } from 'lucide-react';

import { Button } from '@/components/Button';

import { ModeButton } from '../ModeButton';
import { formatWait, searchTitle } from './helpers';
import { useQuickMatch } from './hooks/useQuickMatch';
import type { QuickMatchPanelProps } from './types';

/** Search a match with other online players (the party goes together), or the running search. */
export const QuickMatchPanel = ({ teamSize }: QuickMatchPanelProps) => {
  const { queue, blocked, subtitle, friendlyWarning, search, cancel } = useQuickMatch(teamSize);

  if (!queue) {
    return (
      <>
        <ModeButton
          tone="primary"
          icon={Zap}
          title="Partida rápida"
          subtitle={subtitle}
          onClick={search}
          disabled={blocked}
        />
        {friendlyWarning && (
          <p className="-mt-2 flex gap-2.5 rounded-2xl bg-amber-50 px-3.5 py-2.5 text-sm leading-snug text-amber-950 ring-1 ring-amber-200">
            <Handshake className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>
              <strong className="font-semibold">Sua party tem convidado:</strong> a partida rápida é amistosa, só contra
              grupos com convidado, e ninguém ganha nem perde PDL.
            </span>
          </p>
        )}
      </>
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
          {searchTitle(queue.teamSize, queue.ranked)}{' '}
          <span className="tabular-nums">{formatWait(queue.waitedSeconds)}</span>
        </span>
        <span className="block text-sm text-white/75">
          {queue.searching} {queue.searching === 1 ? 'jogador' : 'jogadores'} na fila
          {queue.ranked ? '' : ' · sem PDL'} · bots completam o que faltar
        </span>
      </span>
      <Button variant="secondary" size="sm" onClick={cancel}>
        <X /> Cancelar
      </Button>
    </div>
  );
};
