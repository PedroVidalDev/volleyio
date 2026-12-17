import 'reflect-metadata';

import { MAX_RANK_POINTS, clampRankPoints, createMatchStats, type PlayerMatchStats } from '@volleyio/shared';
import { describe, expect, it } from 'vitest';

import { MatchPerformance } from '../entities/matchPerformance.entity.js';
import type { RankRepository } from '../repositories/rank.repository.js';
import { RankService } from './rank.service.js';

/** In-memory stand-in for the Prisma repository. */
function setup(points: Record<string, number>) {
  const ranks = {
    addPoints: async (userId: string, delta: number) => {
      if (!(userId in points)) return undefined;
      const before = points[userId];
      points[userId] = clampRankPoints(before + delta);
      return { before, after: points[userId] };
    },
  } as unknown as RankRepository;
  return new RankService(ranks);
}

const stats = (overrides: Partial<PlayerMatchStats>) => ({ ...createMatchStats(), pointsPlayed: 25, ...overrides });
/** About the bots' average in 4v4 (rating ≈ 0.63 per point). */
const AVERAGE_4V4 = stats({ kills: 2, receptions: 3, digs: 9, assists: 2, blockTouches: 5, errors: 1 });
const GREAT_4V4 = stats({ kills: 8, blocks: 2, aces: 1, receptions: 4, digs: 10, assists: 3 });
const POOR_4V4 = stats({ kills: 0, digs: 2, errors: 4 });

describe('MatchPerformance', () => {
  it('is near zero for an average game and bounded to [-1, 1]', () => {
    expect(Math.abs(MatchPerformance.fromStats(AVERAGE_4V4, 4).score)).toBeLessThan(0.3);
    expect(MatchPerformance.fromStats(GREAT_4V4, 4).score).toBe(1);
    expect(MatchPerformance.fromStats(POOR_4V4, 4).score).toBe(-1);
  });

  it('turns the result into 20 PDL, moved up to 10 by performance', () => {
    expect(MatchPerformance.fromStats(GREAT_4V4, 4).rankDelta(true)).toBe(30);
    expect(MatchPerformance.fromStats(GREAT_4V4, 4).rankDelta(false)).toBe(-10);
    expect(MatchPerformance.fromStats(POOR_4V4, 4).rankDelta(true)).toBe(10);
    expect(MatchPerformance.fromStats(POOR_4V4, 4).rankDelta(false)).toBe(-30);
    expect(MatchPerformance.fromStats(createMatchStats(), 4).rankDelta(true)).toBe(20);
  });
});

describe('RankService', () => {
  it('adds the PDL and reports before, after and the performance', async () => {
    const points = { ana: 90 };
    const result = await setup(points).recordMatch('ana', true, GREAT_4V4, 4);
    expect(result).toMatchObject({ won: true, before: 90, after: 120, delta: 30, performance: 1, abandoned: false });
    expect(points.ana).toBe(120);
  });

  it('keeps the ladder between Iron 1 at 0 PDL and Gold 3 at 100 PDL', async () => {
    const points = { low: 5, high: MAX_RANK_POINTS - 4 };
    const service = setup(points);
    expect(await service.recordMatch('low', false, POOR_4V4, 4)).toMatchObject({ before: 5, after: 0, delta: -30 });
    expect(await service.recordMatch('high', true, GREAT_4V4, 4)).toMatchObject({ after: MAX_RANK_POINTS });
  });

  it('charges the worst loss for abandoning', async () => {
    const points = { caio: 250 };
    const result = await setup(points).recordAbandon('caio', createMatchStats());
    expect(result).toMatchObject({ won: false, before: 250, after: 220, delta: -30, abandoned: true });
  });

  it('ignores users that no longer exist', async () => {
    expect(await setup({}).recordMatch('ghost', true, AVERAGE_4V4, 4)).toBeUndefined();
  });
});
