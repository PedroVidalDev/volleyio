import { RankTier } from '@volleyio/shared';

export const FILL_CLASS: Record<RankTier, string> = {
  [RankTier.Iron]: 'from-stone-700 to-stone-500',
  [RankTier.Silver]: 'from-slate-500 to-sky-300',
  [RankTier.Gold]: 'from-amber-500 to-yellow-300',
};

/** Same curve as the PDL count-up next to the bar (ease-out cubic). */
export const FILL_EASING = 'cubic-bezier(0.33, 1, 0.68, 1)';
