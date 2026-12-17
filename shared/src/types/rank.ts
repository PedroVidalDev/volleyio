import type { RankTier } from '../constants/rank.js';

/** A player's position on the ranked ladder, derived from their total rank points. */
export interface RankView {
  tier: RankTier;
  /** 1, 2 or 3. */
  division: number;
  /** PDL inside the current division, 0..100. */
  pdl: number;
  /** 0 (Iron 1) .. 8 (Gold 3): comparable across tiers. */
  index: number;
}

/** What a player did in one match, as counted by the server. */
export interface PlayerMatchStats {
  /** Attacks that won the point. */
  kills: number;
  /** Serves that won the point. */
  aces: number;
  /** Blocks that won the point. */
  blocks: number;
  /** Blocks that touched the ball and kept the rally going. */
  blockTouches: number;
  /** Serve receptions the team kept in play. */
  receptions: number;
  /** Attacks received (digs) the team kept in play. */
  digs: number;
  /** Sets that a teammate turned into a point. */
  assists: number;
  /** Faults that gave the point away (out, serve fault, double touch...). */
  errors: number;
  /** Points played while this player was on court. */
  pointsPlayed: number;
}

/** Sent to each player when a ranked match ends (or they abandon one). */
export interface RankResult {
  won: boolean;
  /** Total rank points before and after the match (see rankFromPoints). */
  before: number;
  after: number;
  /** PDL the result was worth before the ladder's floor and ceiling were applied. */
  delta: number;
  /** -1 (played very badly) .. 1 (played very well). */
  performance: number;
  stats: PlayerMatchStats;
  abandoned: boolean;
}
