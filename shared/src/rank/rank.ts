import { DIVISIONS_PER_TIER, MAX_RANK_POINTS, PDL_PER_DIVISION, type RankTier } from '../constants/rank.js';
import type { PlayerMatchStats, RankResult, RankView } from '../types/rank.js';

const LAST_DIVISION_INDEX = MAX_RANK_POINTS / PDL_PER_DIVISION - 1;

export function clampRankPoints(points: number): number {
  return Math.min(MAX_RANK_POINTS, Math.max(0, Math.round(points)));
}

/** Tier, division and PDL for a total of rank points (0 = Iron 1 with 0 PDL). */
export function rankFromPoints(points: number): RankView {
  const total = clampRankPoints(points);
  const index = Math.min(Math.floor(total / PDL_PER_DIVISION), LAST_DIVISION_INDEX);
  return {
    tier: Math.floor(index / DIVISIONS_PER_TIER) as RankTier,
    division: (index % DIVISIONS_PER_TIER) + 1,
    pdl: total - index * PDL_PER_DIVISION,
    index,
  };
}

export function createMatchStats(): PlayerMatchStats {
  return {
    kills: 0,
    aces: 0,
    blocks: 0,
    blockTouches: 0,
    receptions: 0,
    digs: 0,
    assists: 0,
    errors: 0,
    pointsPlayed: 0,
  };
}

const STAT_KEYS = Object.keys(createMatchStats()) as Array<keyof PlayerMatchStats>;

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** Shape check for a rank result received over the network. */
export function isRankResult(value: unknown): value is RankResult {
  if (typeof value !== 'object' || value === null) return false;
  const r = value as Record<string, unknown>;
  const stats = r.stats as Record<string, unknown> | null | undefined;
  return (
    typeof r.won === 'boolean' &&
    typeof r.abandoned === 'boolean' &&
    isFiniteNumber(r.before) &&
    isFiniteNumber(r.after) &&
    isFiniteNumber(r.delta) &&
    isFiniteNumber(r.performance) &&
    typeof stats === 'object' &&
    stats !== null &&
    STAT_KEYS.every((key) => isFiniteNumber(stats[key]))
  );
}
