import { Team } from '@volleyio/shared';
import { Volleyball } from 'lucide-react';

import { useHudStore } from '@/game/runtime/hudStore';

import { TEAM_LABEL, TEAM_TEXT_CLASS } from '../../../../consts';
import { SCORE_TEAMS, TEAM_BG_CLASS, TOUCH_SLOTS } from './consts';

/** Score, serving team and touches used by the team in possession. */
export const Scoreboard = () => {
  const match = useHudStore((state) => state.match);
  const scores: Record<number, number> = { [Team.A]: match.scoreA, [Team.B]: match.scoreB };
  const touchTeam = match.touchTeam;

  return (
    <div className="pointer-events-none absolute top-4 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2">
      <div className="hud-panel flex items-center overflow-hidden rounded-2xl">
        {SCORE_TEAMS.map((team) => (
          <div
            key={team}
            className={`flex items-center gap-3 px-4 py-1.5 ${team === Team.B ? 'flex-row-reverse' : 'border-r border-white/10'}`}
          >
            <span className={`h-3 w-3 rounded-full ${TEAM_BG_CLASS[team]}`} />
            <span className="text-sm font-semibold text-white/85">
              {TEAM_LABEL[team]}
              {team === match.localTeam && <span className="ml-1 font-medium text-white/70">(você)</span>}
            </span>
            <span
              // Keyed by the score so the pop animation replays every time it changes.
              key={scores[team]}
              className={`min-w-8 text-center font-display text-4xl font-bold tabular-nums motion-safe:animate-score-pop ${TEAM_TEXT_CLASS[team]}`}
            >
              {scores[team]}
            </span>
            <Volleyball
              className={`h-4 w-4 text-accent transition-opacity ${match.servingTeam === team ? 'opacity-100' : 'opacity-0'}`}
              aria-label="Saque"
            />
          </div>
        ))}
      </div>
      <div
        className={`hud-panel flex items-center gap-2 rounded-full px-3 py-1 text-xs transition-opacity ${touchTeam < 0 ? 'opacity-0' : ''}`}
      >
        <span className="font-semibold text-white/80">Toques</span>
        {TOUCH_SLOTS.map((slot) => (
          <span
            key={slot}
            className={`h-2.5 w-2.5 rounded-full ${slot <= match.touchCount ? TEAM_BG_CLASS[touchTeam] : 'bg-white/25'}`}
          />
        ))}
      </div>
    </div>
  );
};
