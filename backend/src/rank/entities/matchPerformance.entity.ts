import { RANK_BASE_DELTA, RANK_PERFORMANCE_SWING, type PlayerMatchStats, type TeamSize } from '@volleyio/shared';

/** Value of each counted action: points won and lost weigh the most, keeping the ball alive less. */
const WEIGHTS: Record<Exclude<keyof PlayerMatchStats, 'pointsPlayed'>, number> = {
  kills: 3,
  aces: 3,
  blocks: 3,
  blockTouches: 0.25,
  receptions: 0.75,
  digs: 0.75,
  assists: 1,
  errors: -3,
};

/**
 * Average rating per point and its spread for each format, measured on full bots matches (more
 * players share the ball in 4v4, so the same game earns less per point there). A rating one
 * spread above average is the best possible performance (score 1).
 */
const BASELINE: Record<TeamSize, number> = { 2: 1.0, 3: 1.05, 4: 0.63 };
const SPREAD: Record<TeamSize, number> = { 2: 0.55, 3: 0.48, 4: 0.36 };

/** How well a player did in a match, from -1 (very badly) to 1 (very well). */
export class MatchPerformance {
  private constructor(readonly score: number) {}

  static fromStats(stats: PlayerMatchStats, teamSize: TeamSize): MatchPerformance {
    if (stats.pointsPlayed <= 0) return new MatchPerformance(0);
    let rating = 0;
    for (const [action, weight] of Object.entries(WEIGHTS)) rating += weight * stats[action as keyof typeof WEIGHTS];
    rating /= stats.pointsPlayed;
    const score = (rating - BASELINE[teamSize]) / SPREAD[teamSize];
    return new MatchPerformance(Math.max(-1, Math.min(1, score)));
  }

  /** PDL for the result: ±20, plus up to 10 for playing well (more won, less lost) or minus up to 10. */
  rankDelta(won: boolean): number {
    const adjustment = Math.round(this.score * RANK_PERFORMANCE_SWING);
    return won ? RANK_BASE_DELTA + adjustment : -(RANK_BASE_DELTA - adjustment);
  }
}
