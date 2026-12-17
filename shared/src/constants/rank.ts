/** Ranked tiers, lowest first: Iron (Ferro), Silver (Prata), Gold (Ouro). */
export const RankTier = { Iron: 0, Silver: 1, Gold: 2 } as const;
export type RankTier = (typeof RankTier)[keyof typeof RankTier];

export const RANK_TIER_COUNT = 3;
/** Divisions 1, 2 and 3 inside every tier (1 is the lowest). */
export const DIVISIONS_PER_TIER = 3;
/** PDL (pontos de liga) filling one division's bar. */
export const PDL_PER_DIVISION = 100;
/** Gold 3 is the top: its bar fills up to 100 PDL and stops there. */
export const MAX_RANK_POINTS = (RANK_TIER_COUNT * DIVISIONS_PER_TIER - 1) * PDL_PER_DIVISION + PDL_PER_DIVISION;

/** PDL won (or lost) by a ranked match before the performance adjustment. */
export const RANK_BASE_DELTA = 20;
/** Playing very well (or very badly) moves the result by up to this many PDL either way. */
export const RANK_PERFORMANCE_SWING = 10;
/** Leaving a ranked match before it ends counts as the worst possible loss. */
export const RANK_ABANDON_DELTA = -(RANK_BASE_DELTA + RANK_PERFORMANCE_SWING);
