import type { RankTier } from '@volleyio/shared';

export interface RankBarProps {
  /** PDL inside the division, 0..100. */
  pdl: number;
  tier: RankTier;
  /** How long a change of `pdl` takes to slide (0 = jump). */
  durationMs?: number;
  /** Height (and any extra) classes. */
  className?: string;
}
