import { ArrowLeftRight, Bot, Crown } from 'lucide-react';

import { Button } from '@/components/Button';

import { TEAM_STYLE } from './consts';
import type { TeamColumnProps } from './types';

/** One team's slots: humans first, then the slots bots will fill. */
export const TeamColumn = ({ team, seats, teamSize, canJoin, onJoin }: TeamColumnProps) => {
  const style = TEAM_STYLE[team];
  const free = Math.max(0, teamSize - seats.length);

  return (
    <div className="glass-panel flex animate-rise flex-col overflow-hidden [animation-delay:120ms]">
      <div className={`flex items-center justify-between px-5 py-3.5 text-white ${style.header}`}>
        <h2 className="font-display text-xl font-semibold">{style.label}</h2>
        <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-xs font-bold tabular-nums">
          {seats.length}/{teamSize}
        </span>
      </div>
      <ul className="flex flex-1 flex-col gap-2 p-4">
        {seats.map((seat) => (
          <li
            key={seat.id}
            className={`flex animate-pop items-center gap-3 rounded-xl bg-white px-3 py-2.5 ${seat.isLocal ? 'ring-2 ring-accent' : 'ring-1 ring-ink/8'}`}
          >
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-xl font-display font-semibold text-white ${style.avatar}`}
            >
              {seat.name.charAt(0).toUpperCase()}
            </span>
            <span className="font-semibold text-ink">{seat.name}</span>
            {seat.isLocal && (
              <span className="rounded-full bg-accent/35 px-2 py-0.5 text-[11px] font-bold tracking-wide text-ink/75">
                VOCÊ
              </span>
            )}
            {seat.isHost && (
              <span className="ml-auto" title="Host">
                <Crown className="h-5 w-5 text-accent-deep" />
              </span>
            )}
          </li>
        ))}
        {Array.from({ length: free }, (_, index) => (
          <li
            key={`bot-${index}`}
            className="flex items-center gap-3 rounded-xl border-2 border-dashed border-ink/12 px-3 py-2 text-ink-muted"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink/5">
              <Bot className="h-5 w-5" />
            </span>
            <span className="text-sm font-medium">Vaga livre · um bot joga aqui</span>
          </li>
        ))}
      </ul>
      {canJoin && (
        <Button variant="secondary" className="mx-4 mb-4" onClick={onJoin} disabled={free === 0}>
          <ArrowLeftRight /> {free === 0 ? 'Time cheio' : 'Trocar para este time'}
        </Button>
      )}
    </div>
  );
};
