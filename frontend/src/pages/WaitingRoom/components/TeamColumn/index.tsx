import { TEAM_SIZE } from '@volleyio/shared';

import { Button } from '@/components/Button';

import { TEAM_STYLE } from './consts';
import type { TeamColumnProps } from './types';

/** One team's four slots: humans first, then the slots bots will fill. */
export const TeamColumn = ({ team, seats, canJoin, onJoin }: TeamColumnProps) => {
  const style = TEAM_STYLE[team];
  const free = TEAM_SIZE - seats.length;

  return (
    <div className="cartoon-panel flex flex-col overflow-hidden">
      <h2 className={`cartoon-title px-5 py-3 text-2xl ${style.header}`}>{style.label}</h2>
      <ul className="flex flex-col gap-2 p-4">
        {seats.map((seat) => (
          <li
            key={seat.id}
            className={`flex items-center gap-3 rounded-xl border-[3px] border-ink bg-white px-3 py-2 ${seat.isLocal ? 'ring-4 ring-accent' : ''}`}
          >
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-full border-[3px] border-ink font-bold text-white ${style.avatar}`}
            >
              {seat.name.charAt(0).toUpperCase()}
            </span>
            <span className="font-bold text-ink">{seat.name}</span>
            {seat.isLocal && <span className="text-xs font-bold text-ink/50">(você)</span>}
            {seat.isHost && (
              <span className="ml-auto text-lg" title="Host">
                👑
              </span>
            )}
          </li>
        ))}
        {Array.from({ length: free }, (_, index) => (
          <li
            key={`bot-${index}`}
            className="flex items-center gap-3 rounded-xl border-[3px] border-dashed border-ink/30 px-3 py-2 text-ink/45"
          >
            <span className="flex h-8 w-8 items-center justify-center text-xl">🤖</span>
            <span className="font-semibold">Vaga livre — um bot joga aqui</span>
          </li>
        ))}
      </ul>
      {canJoin && (
        <Button variant="secondary" className="mx-4 mb-4" onClick={onJoin} disabled={free === 0}>
          {free === 0 ? 'Time cheio' : 'Trocar para este time'}
        </Button>
      )}
    </div>
  );
};
