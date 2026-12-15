import { Team } from '@volleyio/shared';

import { useHudStore } from '@/game/runtime/hudStore';

import { TEAM_LABEL } from '../../../../consts';
import { SCORE_TEAMS, TEAM_BG_CLASS, TOUCH_SLOTS } from './consts';

/** Score, serving team and touches used by the team in possession. */
export const Scoreboard = () => {
  const match = useHudStore((state) => state.match);
  const scores: Record<number, number> = { [Team.A]: match.scoreA, [Team.B]: match.scoreB };
  const touchTeam = match.touchTeam;

  return (
    <div className="pointer-events-none absolute top-4 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2">
      <div className="flex items-center gap-1 overflow-hidden rounded-2xl bg-black/50 ring-1 ring-white/10 backdrop-blur">
        {SCORE_TEAMS.map((team) => (
          <div key={team} className={`flex items-center gap-3 px-5 py-2 ${team === Team.B ? 'flex-row-reverse' : ''}`}>
            <span className={`h-3 w-3 rounded-full ${TEAM_BG_CLASS[team]}`} />
            <span className="text-sm font-semibold text-white/80">
              {TEAM_LABEL[team]}
              {team === match.localTeam && <span className="ml-1 text-white/50">(você)</span>}
            </span>
            <span className="min-w-8 text-center text-3xl font-black tabular-nums">{scores[team]}</span>
            <span className={`text-xs ${match.servingTeam === team ? 'opacity-100' : 'opacity-0'}`} title="Saque">
              🏐
            </span>
          </div>
        ))}
      </div>
      <div
        className={`flex items-center gap-2 rounded-full bg-black/40 px-3 py-1 text-xs ${touchTeam < 0 ? 'opacity-0' : ''}`}
      >
        <span className="text-white/70">Toques</span>
        {TOUCH_SLOTS.map((slot) => (
          <span
            key={slot}
            className={`h-2.5 w-2.5 rounded-full ${slot <= match.touchCount ? TEAM_BG_CLASS[touchTeam] : 'bg-white/20'}`}
          />
        ))}
      </div>
    </div>
  );
};
