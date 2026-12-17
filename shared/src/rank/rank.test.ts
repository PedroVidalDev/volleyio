import { describe, expect, it } from 'vitest';

import { MAX_RANK_POINTS, RankTier } from '../constants/rank.js';
import { clampRankPoints, createMatchStats, isRankResult, rankFromPoints } from './rank.js';

describe('rankFromPoints', () => {
  it('starts at Iron 1 with 0 PDL', () => {
    expect(rankFromPoints(0)).toEqual({ tier: RankTier.Iron, division: 1, pdl: 0, index: 0 });
  });

  it('walks Iron 1-3, Silver 1-3, Gold 1-3 every 100 PDL', () => {
    expect(rankFromPoints(99)).toMatchObject({ tier: RankTier.Iron, division: 1, pdl: 99 });
    expect(rankFromPoints(100)).toMatchObject({ tier: RankTier.Iron, division: 2, pdl: 0 });
    expect(rankFromPoints(345)).toMatchObject({ tier: RankTier.Silver, division: 1, pdl: 45 });
    expect(rankFromPoints(899)).toMatchObject({ tier: RankTier.Gold, division: 3, pdl: 99 });
  });

  it('fills the Gold 3 bar to 100 and stops there', () => {
    expect(MAX_RANK_POINTS).toBe(900);
    expect(rankFromPoints(900)).toMatchObject({ tier: RankTier.Gold, division: 3, pdl: 100, index: 8 });
    expect(rankFromPoints(5000)).toMatchObject({ tier: RankTier.Gold, division: 3, pdl: 100 });
  });

  it('never goes below Iron 1', () => {
    expect(clampRankPoints(-30)).toBe(0);
    expect(rankFromPoints(-30)).toMatchObject({ tier: RankTier.Iron, division: 1, pdl: 0 });
  });
});

describe('isRankResult', () => {
  const valid = {
    won: true,
    before: 80,
    after: 104,
    delta: 24,
    performance: 0.4,
    stats: createMatchStats(),
    abandoned: false,
  };

  it('accepts a well-formed result', () => {
    expect(isRankResult(valid)).toBe(true);
  });

  it('rejects missing or non-numeric fields', () => {
    expect(isRankResult({ ...valid, after: '104' })).toBe(false);
    expect(isRankResult({ ...valid, stats: { ...createMatchStats(), kills: Number.NaN } })).toBe(false);
    expect(isRankResult(null)).toBe(false);
  });
});
