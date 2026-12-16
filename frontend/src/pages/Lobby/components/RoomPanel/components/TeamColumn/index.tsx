import { ArrowLeftRight, Bot, Crown } from 'lucide-react';

import { Button } from '@/components/Button';

import { TEAM_STYLE } from './consts';
import type { TeamColumnProps } from './types';

/** One team's slots: humans first, then the slots bots will fill. */
export const TeamColumn = ({ team, seats, teamSize, canJoin, onJoin }: TeamColumnProps) => {
  const style = TEAM_STYLE[team];
  const free = Math.max(0, teamSize - seats.length);

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-ink/10">
      <div className={`flex items-center justify-between px-4 py-2 text-white ${style.header}`}>
        <h3 className="font-display text-lg font-semibold">{style.label}</h3>
        <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-xs font-bold tabular-nums">
          {seats.length}/{teamSize}
        </span>
      </div>
      <ul className="flex flex-1 flex-col gap-1.5 p-2.5">
        {seats.map((seat) => (
          <li
            key={seat.id}
            className={`flex animate-pop items-center gap-2.5 rounded-xl bg-white px-2 py-1.5 ${seat.isLocal ? 'ring-2 ring-accent' : 'ring-1 ring-ink/8'}`}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-display font-semibold text-white ${style.avatar}`}
            >
              {seat.name.charAt(0).toUpperCase()}
            </span>
            <span className="min-w-0 truncate font-semibold text-ink">{seat.name}</span>
            {seat.isLocal && (
              <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold tracking-wide text-ink">
                VOCÊ
              </span>
            )}
            {seat.isHost && (
              <span className="ml-auto shrink-0" title="Host">
                <Crown className="h-5 w-5 text-accent-deep" />
              </span>
            )}
          </li>
        ))}
        {Array.from({ length: free }, (_, index) => (
          <li
            key={`bot-${index}`}
            className="flex items-center gap-2.5 rounded-xl border-2 border-dashed border-ink/12 px-2 py-1 text-ink-muted"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink/5">
              <Bot className="h-5 w-5" />
            </span>
            <span className="text-sm font-medium">Vaga livre · bot</span>
          </li>
        ))}
      </ul>
      {canJoin && (
        <Button variant="secondary" size="sm" className="mx-2.5 mb-2.5" onClick={onJoin} disabled={free === 0}>
          <ArrowLeftRight /> {free === 0 ? 'Time cheio' : 'Mudar para cá'}
        </Button>
      )}
    </div>
  );
};
