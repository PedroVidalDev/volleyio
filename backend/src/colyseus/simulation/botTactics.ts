import {
  BALL_GRAVITY,
  BALL_RADIUS,
  COURT_HALF_LENGTH,
  COURT_HALF_WIDTH,
  NET_HEIGHT,
  type CourtSide,
  type Point2,
} from '@volleyio/shared';

import type { EnginePlayer } from './types.js';

const OUT_JUDGE_MARGIN = 0.45;
const NET_SAFETY_MARGIN = 0.12;
/** Attackers avoid sending the ball across the net right above an opponent standing near it. */
const BLOCK_THREAT_NET_DISTANCE = 1.6;
const BLOCK_SHADOW_WIDTH = 1.1;
const BLOCK_SHADOW_PENALTY = 2.5;
/** Candidate target spots in the opponent half, as (team-view x, depth from net). */
const TARGET_XS = [-3.4, -1.7, 0, 1.7, 3.4];
const TARGET_DEPTHS = [1.6, 4.5, 7.6];

/** Roughly gaussian noise (sum of uniforms) used to make bot aim imperfect. */
export function aimNoise(sigma: number): number {
  return (Math.random() + Math.random() + Math.random() - 1.5) * sigma * 1.4;
}

/** Bots let a ball drop when it is clearly landing outside the court. */
export function isClearlyOut(x: number, z: number): boolean {
  return Math.abs(x) > COURT_HALF_WIDTH + OUT_JUDGE_MARGIN || Math.abs(z) > COURT_HALF_LENGTH + OUT_JUDGE_MARGIN;
}

/** Whether a straight drive (spike / jump serve) from the contact point clears the net. */
export function driveClearsNet(
  fromX: number,
  fromY: number,
  fromZ: number,
  toX: number,
  toZ: number,
  speed: number,
): boolean {
  if (fromZ < 0 === toZ < 0) return false;
  const dist = Math.hypot(toX - fromX, toZ - fromZ);
  const time = Math.max(0.05, dist / speed);
  const vy = (BALL_RADIUS - fromY) / time + 0.5 * BALL_GRAVITY * time;
  const t = (Math.abs(fromZ) / Math.abs(toZ - fromZ)) * time;
  const height = fromY + vy * t - 0.5 * BALL_GRAVITY * t * t;
  return height >= NET_HEIGHT + BALL_RADIUS + NET_SAFETY_MARGIN;
}

function netCrossingX(fromX: number, fromZ: number, toX: number, toZ: number): number {
  const t = Math.abs(fromZ) / Math.max(1e-3, Math.abs(toZ - fromZ));
  return fromX + (toX - fromX) * t;
}

/**
 * Picks the spot in the defending half that is farthest from its defenders (with some randomness).
 * When `drive` is given, only spots reachable by a straight drive over the net are considered.
 * Returns false when no candidate qualifies.
 */
export function chooseOpenSpot(
  defendingSide: CourtSide,
  players: ReadonlyArray<EnginePlayer>,
  out: Point2,
  drive?: { x: number; y: number; z: number; speed: number },
): boolean {
  let bestScore = Number.NEGATIVE_INFINITY;
  for (const tx of TARGET_XS) {
    for (const depth of TARGET_DEPTHS) {
      const x = tx;
      const z = depth * defendingSide;
      if (drive && !driveClearsNet(drive.x, drive.y, drive.z, x, z, drive.speed)) continue;
      let nearest = Number.POSITIVE_INFINITY;
      let blockPenalty = 0;
      const crossX = drive ? netCrossingX(drive.x, drive.z, x, z) : 0;
      for (const p of players) {
        if (p.sim.side !== defendingSide) continue;
        nearest = Math.min(nearest, Math.hypot(p.sim.x - x, p.sim.z - z));
        const nearNet = Math.abs(p.sim.z) < BLOCK_THREAT_NET_DISTANCE;
        if (drive && nearNet && Math.abs(p.sim.x - crossX) < BLOCK_SHADOW_WIDTH) blockPenalty = BLOCK_SHADOW_PENALTY;
      }
      const score = nearest - blockPenalty + Math.random() * 1.5;
      if (score > bestScore) {
        bestScore = score;
        out.x = x;
        out.z = z;
      }
    }
  }
  return bestScore > Number.NEGATIVE_INFINITY;
}

/**
 * Unforced error: moves an aim point out of bounds on the defending side (long or wide), the way
 * a real attack or serve sometimes sails out.
 */
export function pushAimOut(defendingSide: CourtSide, out: Point2): void {
  if (Math.random() < 0.5) {
    out.z = defendingSide * (COURT_HALF_LENGTH + 0.6 + Math.random() * 1.6);
  } else {
    out.x = (Math.random() < 0.5 ? -1 : 1) * (COURT_HALF_WIDTH + 0.5 + Math.random() * 1.4);
  }
}

/** A shanked reception: the ball flies off the platform somewhere wide of the own court. */
export function shankAim(ownSide: CourtSide, out: Point2): void {
  out.x = (Math.random() < 0.5 ? -1 : 1) * (COURT_HALF_WIDTH + 1 + Math.random() * 3);
  out.z = ownSide * (2 + Math.random() * 6);
}
