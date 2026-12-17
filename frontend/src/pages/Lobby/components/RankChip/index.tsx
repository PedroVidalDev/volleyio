import { PDL_PER_DIVISION, rankFromPoints } from '@volleyio/shared';

import { RankBadge } from '@/components/RankBadge';
import { RankBar } from '@/components/RankBar';
import { rankLabel } from '@/utils/rank';

import type { RankChipProps } from './types';

/** The player's rank in the header: badge, division and how full its PDL bar is. */
export const RankChip = ({ points }: RankChipProps) => {
  const rank = rankFromPoints(points);

  return (
    <div
      className="card-panel flex items-center gap-2.5 rounded-2xl py-1.5 pr-4 pl-2"
      title="Elo ranqueado: a partida rápida vale PDL"
    >
      <RankBadge points={points} className="h-10 w-10" />
      <span className="w-40 leading-tight">
        <span className="flex items-baseline justify-between gap-2 whitespace-nowrap">
          <span className="font-display font-semibold text-ink">{rankLabel(points)}</span>
          <span className="text-xs font-semibold text-ink-muted tabular-nums">
            {rank.pdl}/{PDL_PER_DIVISION} PDL
          </span>
        </span>
        <RankBar pdl={rank.pdl} tier={rank.tier} className="mt-1.5 h-2" />
      </span>
    </div>
  );
};
