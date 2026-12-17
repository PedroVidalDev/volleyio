import { RANK_ABANDON_DELTA, type PlayerMatchStats, type RankResult, type TeamSize } from '@volleyio/shared';
import { inject, injectable } from 'tsyringe';

import { MatchPerformance } from '../entities/matchPerformance.entity.js';
import { RankRepository } from '../repositories/rank.repository.js';

/** Ranked results of quick matches: PDL from the result and the player's performance. */
@injectable()
export class RankService {
  constructor(@inject(RankRepository) private readonly ranks: RankRepository) {}

  async recordMatch(
    userId: string,
    won: boolean,
    stats: PlayerMatchStats,
    teamSize: TeamSize,
  ): Promise<RankResult | undefined> {
    const performance = MatchPerformance.fromStats(stats, teamSize);
    const delta = performance.rankDelta(won);
    const change = await this.ranks.addPoints(userId, delta);
    if (!change) return undefined;
    return { won, ...change, delta, performance: performance.score, stats, abandoned: false };
  }

  /** Leaving before the end is the worst possible loss, whatever the score. */
  async recordAbandon(userId: string, stats: PlayerMatchStats): Promise<RankResult | undefined> {
    const change = await this.ranks.addPoints(userId, RANK_ABANDON_DELTA);
    if (!change) return undefined;
    return { won: false, ...change, delta: RANK_ABANDON_DELTA, performance: -1, stats, abandoned: true };
  }
}
