import { RankTier, rankFromPoints } from '@volleyio/shared';

const TIER_LABEL: Record<RankTier, string> = {
  [RankTier.Iron]: 'Ferro',
  [RankTier.Silver]: 'Prata',
  [RankTier.Gold]: 'Ouro',
};

/** 345 rank points → "Prata 1". */
export function rankLabel(points: number): string {
  const rank = rankFromPoints(points);
  return `${TIER_LABEL[rank.tier]} ${rank.division}`;
}
