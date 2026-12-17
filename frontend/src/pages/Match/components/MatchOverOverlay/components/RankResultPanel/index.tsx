import { PDL_PER_DIVISION, rankFromPoints } from '@volleyio/shared';

import { RankBadge } from '@/components/RankBadge';
import { RankBar } from '@/components/RankBar';
import { rankLabel } from '@/utils/rank';

import { RankChangeStage } from './components/RankChangeStage';
import { STAT_ITEMS } from './consts';
import { deltaBreakdown, formatSigned } from './helpers';
import { useCountUp } from './hooks/useCountUp';
import { useRankReveal } from './hooks/useRankReveal';
import type { RankResultPanelProps } from './types';

/** Quick match over: the PDL won or lost and why, the rank bar moving, and the player's stats. */
export const RankResultPanel = ({ result }: RankResultPanelProps) => {
  const { step, change, frame, closeStage } = useRankReveal(result);
  const countRef = useCountUp(frame.pdl, frame.durationMs);
  const landed = step === 'done' && change !== 0;

  return (
    <section aria-label="Resultado ranqueado" className="w-full rounded-2xl bg-ink/5 p-4 text-left">
      <div className="flex items-center gap-3">
        <span key={landed ? 'landed' : 'shown'} className={landed ? 'motion-safe:animate-pop' : undefined}>
          <RankBadge points={frame.points} className="h-14 w-14" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="font-display text-xl font-semibold text-ink">{rankLabel(frame.points)}</span>
            <span className="text-sm font-semibold text-ink-muted tabular-nums">
              <span ref={countRef} />/{PDL_PER_DIVISION} PDL
            </span>
          </span>
          <RankBar
            pdl={frame.pdl}
            tier={rankFromPoints(frame.points).tier}
            durationMs={frame.durationMs}
            className="mt-1.5 h-3"
          />
        </span>
        {/* Laid out from the start (hidden), so the bar keeps its width when the chip pops in. */}
        <span
          className={`rounded-xl px-2.5 py-1 font-display text-lg font-bold whitespace-nowrap ${
            step === 'start' ? 'invisible' : 'animate-pop'
          } ${result.delta >= 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}
        >
          {formatSigned(result.delta)} PDL
        </span>
      </div>
      <p className="mt-2 text-xs font-semibold text-ink-muted">{deltaBreakdown(result)}</p>
      <ul className="mt-3 flex flex-wrap justify-center gap-1.5">
        {STAT_ITEMS.map(({ key, label }) => (
          <li key={key} className="w-19 rounded-xl bg-white px-1 py-1.5 text-center">
            <span
              className={`block font-display text-lg leading-none font-bold tabular-nums ${
                result.stats[key] > 0 ? 'text-ink' : 'text-ink-muted'
              }`}
            >
              {result.stats[key]}
            </span>
            <span className="mt-0.5 block text-[11px] font-semibold text-ink-muted">{label}</span>
          </li>
        ))}
      </ul>
      {step === 'stage' && <RankChangeStage from={result.before} to={result.after} onClose={closeStage} />}
    </section>
  );
};
