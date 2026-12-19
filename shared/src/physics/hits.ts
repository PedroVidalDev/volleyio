import { NET_HEIGHT } from '../constants/court.js';
import { BALL_GRAVITY, BALL_RADIUS, PLAYER_RADIUS, RALLY_PACE_MAX, RALLY_PACE_STEP } from '../constants/physics.js';
import {
  BEATEN_BLOCK_DEFLECTION,
  BEATEN_BLOCK_SPEED_KEPT,
  BLOCK_BREAK_FORCE,
  BLOCK_REBOUND_BASE,
  BLOCK_REBOUND_FACTOR,
  BLOCK_SOFT_THRESHOLD,
  BLOCK_ZONE,
  BUMP_ACTIVE_TIME,
  BUMP_APEX_BASE,
  BUMP_APEX_MAX,
  BUMP_APEX_PER_METER,
  BUMP_MAX_DISTANCE,
  BUMP_ZONE,
  DIG_APEX,
  DIG_MAX_DISTANCE,
  DIVE_ACTIVE_TIME,
  DIVE_ZONE,
  FLOAT_SERVE_APEX,
  FLOAT_SERVE_MISS,
  JUMP_SERVE_MISS,
  JUMP_SERVE_MISS_SCALE_MAX,
  JUMP_SERVE_MISS_SCALE_MIN,
  JUMP_SERVE_SPEED_MAX,
  JUMP_SERVE_SPEED_MIN,
  SET_ACTIVE_TIME,
  SET_APEX_FAST,
  SET_APEX_HIGH,
  SET_FAST_PASS_HEIGHT,
  SET_MAX_DISTANCE,
  SERVE_SWEET_SPOT,
  SET_ZONE,
  SHANK_MAX_ANGLE,
  SOFT_BLOCK_SPEED_KEPT,
  SHANK_MAX_STRETCH,
  SPIKE_ACTIVE_TIME,
  SPIKE_MAX_DISTANCE,
  SPIKE_MIN_DISTANCE,
  SPIKE_SPEED_MAX,
  SPIKE_SPEED_MIN,
  SPIKE_ZONE,
  STEADY_RECEIVE_STAMINA,
} from '../constants/player.js';
import type { BallSim } from '../types/ball.js';
import { HitKind } from '../types/hit.js';
import { PlayerAction, type PlayerSim } from '../types/player.js';
import type { Point2 } from './court.js';
import { lerp } from './math.js';

const NET_CLEARANCE = 0.45;
const APEX_STEP = 0.25;
const LOB_APEX_CAP = 8.5;
/** When no arc up to the cap clears the net, the landing spot slides deeper along the aim line. */
const TARGET_EXTENSION_STEP = 0.3;
const MAX_TARGET_EXTENSION = 6;
const SERVE_MAX_DISTANCE = 25;
const SERVE_MIN_DISTANCE = 4;
/** Room a jump serve leaves above the tape (the ball radius aside). */
const DRIVE_NET_CLEARANCE = 0.1;

const target: Point2 = { x: 0, z: 0 };

/** Serves are a bump (float serve) or a spike (jump serve). */
type ServeKind = typeof HitKind.Bump | typeof HitKind.Spike;

/** Round hit zones (the block is a box, see hitZoneOverlap). */
const ROUND_ZONES = {
  [HitKind.Bump]: BUMP_ZONE,
  [HitKind.Spike]: SPIKE_ZONE,
  [HitKind.Dig]: DIVE_ZONE,
  [HitKind.Set]: SET_ZONE,
} as const;

/** Horizontal speed of a spike, or of a jump serve, swung with `power` (0..1). */
export function spikeSpeed(power: number, isServe: boolean): number {
  return isServe
    ? lerp(JUMP_SERVE_SPEED_MIN, JUMP_SERVE_SPEED_MAX, power)
    : lerp(SPIKE_SPEED_MIN, SPIKE_SPEED_MAX, power);
}

/** Peak height of a set charged with `power` (0..1): a tap goes high, a full charge flies low and fast. */
export function setApex(power: number): number {
  return lerp(SET_APEX_HIGH, SET_APEX_FAST, power);
}

/** Which contact the player's current action can produce right now, or -1 when none. */
export function activeHitKind(p: PlayerSim): HitKind | -1 {
  if (p.actionHit) return -1;
  switch (p.action) {
    case PlayerAction.Bump:
      return p.actionTime < BUMP_ACTIVE_TIME ? HitKind.Bump : -1;
    case PlayerAction.Spike:
      return p.actionTime < SPIKE_ACTIVE_TIME ? HitKind.Spike : -1;
    case PlayerAction.Block:
      return HitKind.Block;
    case PlayerAction.Dive:
      return p.actionTime < DIVE_ACTIVE_TIME ? HitKind.Dig : -1;
    case PlayerAction.Set:
      return p.actionTime < SET_ACTIVE_TIME ? HitKind.Set : -1;
    default:
      return -1;
  }
}

/**
 * Normalized overlap of the ball with the hit zone of `kind` (0 = dead center, up to 1 = edge),
 * or -1 when the ball is outside. Bots use it with the same zones the server enforces.
 *
 * For a block, depth across the net only decides whether the blocker reaches the ball; the overlap
 * is how centered the ball meets the hands along the net and in height. A spike moves too far in one
 * tick to be caught deep in the hands, so depth would make even a perfect block look like a graze.
 * A ball under the hands runs into the arms and body: a touch, but never a centered one (1).
 */
export function hitZoneOverlap(p: PlayerSim, kind: HitKind, bx: number, by: number, bz: number): number {
  if (kind === HitKind.Block) {
    const towardNet = -p.side;
    const dz = Math.abs(bz - (p.z + towardNet * BLOCK_ZONE.towardNet)) / (BLOCK_ZONE.halfZ + BALL_RADIUS);
    if (dz > 1) return -1;
    if (belowBlockHands(p, by)) {
      const onBody = Math.abs(bx - p.x) <= PLAYER_RADIUS + BALL_RADIUS && by >= p.y;
      return onBody ? 1 : -1;
    }
    const dx = Math.abs(bx - p.x) / (BLOCK_ZONE.halfX + BALL_RADIUS);
    const dy = Math.abs(by - (p.y + BLOCK_ZONE.up)) / (BLOCK_ZONE.halfY + BALL_RADIUS);
    const centering = Math.max(dx, dy);
    return centering <= 1 ? centering : -1;
  }
  const zone = ROUND_ZONES[kind];
  const cx = p.x + Math.sin(p.yaw) * zone.forward;
  const cy = p.y + zone.up;
  const cz = p.z + Math.cos(p.yaw) * zone.forward;
  const reach = zone.radius + BALL_RADIUS;
  const dist = Math.hypot(bx - cx, by - cy, bz - cz);
  return dist <= reach ? dist / reach : -1;
}

/** Whether a ball at height `by` passes under a blocker's hands (into the arms and body). */
function belowBlockHands(p: PlayerSim, by: number): boolean {
  return by < p.y + BLOCK_ZONE.up - BLOCK_ZONE.halfY - BALL_RADIUS;
}

/**
 * Applies the outgoing ball velocity for a contact, sending it toward the player's aim point.
 * `overlap` is the normalized zone overlap from hitZoneOverlap (only blocks use it). Spikes are as
 * strong as the player's charged `power`, and sets as fast and flat. Strength matters on the other side too: a
 * strong spike goes through a block that meets it with the edge of the hands (a well placed, well
 * timed block still stuffs it, and the arms and body under the hands always pop it up), and a tired
 * player passes a hard ball off line. Every touch after the serve also makes the rally a little faster.
 */
export function applyHit(ball: BallSim, p: PlayerSim, kind: HitKind, isServe: boolean, overlap: number): void {
  const strain = receiveStrain(ball, p);
  const stuffed = kind === HitKind.Block && overlap < BLOCK_SOFT_THRESHOLD;
  const offBody = kind === HitKind.Block && belowBlockHands(p, ball.y);
  const blockBeaten = kind === HitKind.Block && !stuffed && !offBody && ball.force >= BLOCK_BREAK_FORCE;
  switch (kind) {
    case HitKind.Bump: {
      if (isServe) {
        clampTarget(ball, p, SERVE_MIN_DISTANCE, SERVE_MAX_DISTANCE);
        missServe(ball, p, kind, FLOAT_SERVE_MISS, 1);
        applyLob(ball, target.x, target.z, FLOAT_SERVE_APEX);
        break;
      }
      const dist = clampTarget(ball, p, 0, BUMP_MAX_DISTANCE);
      shankTarget(ball, p, strain);
      applyLob(ball, target.x, target.z, Math.min(BUMP_APEX_MAX, BUMP_APEX_BASE + dist * BUMP_APEX_PER_METER));
      break;
    }
    case HitKind.Dig:
      clampTarget(ball, p, 0, DIG_MAX_DISTANCE);
      shankTarget(ball, p, strain);
      applyLob(ball, target.x, target.z, DIG_APEX);
      break;
    case HitKind.Spike: {
      const speed = spikeSpeed(p.power, isServe);
      clampTarget(ball, p, SPIKE_MIN_DISTANCE, SPIKE_MAX_DISTANCE);
      if (isServe) {
        deepenServeOverNet(ball, speed);
        missServe(ball, p, kind, JUMP_SERVE_MISS, lerp(JUMP_SERVE_MISS_SCALE_MIN, JUMP_SERVE_MISS_SCALE_MAX, p.power));
      }
      applyDrive(ball, target.x, target.z, speed);
      break;
    }
    case HitKind.Set:
      clampTarget(ball, p, 0, SET_MAX_DISTANCE);
      shankTarget(ball, p, strain);
      applyLob(ball, target.x, target.z, setApex(p.power), lerp(BALL_RADIUS, SET_FAST_PASS_HEIGHT, p.power));
      break;
    case HitKind.Block:
      if (stuffed) applyBlock(ball, p);
      else if (blockBeaten) applyBeatenBlock(ball, p);
      else applySoftBlock(ball, p);
      break;
  }
  // A beaten block leaves the ball as hard as it was; any other touch but a spike takes the force out.
  if (kind === HitKind.Spike) ball.force = p.power;
  else if (!blockBeaten) ball.force = 0;
  if (!isServe) ball.pace = Math.min(RALLY_PACE_MAX, ball.pace + RALLY_PACE_STEP);
}

/** How badly `p` handles the incoming ball: 0 for a clean pass, up to 1 when exhausted against a full spike. */
function receiveStrain(ball: BallSim, p: PlayerSim): number {
  if (ball.force <= 0) return 0;
  const fatigue = p.exhausted ? 1 : Math.max(0, (STEADY_RECEIVE_STAMINA - p.stamina) / STEADY_RECEIVE_STAMINA);
  return ball.force * fatigue;
}

/**
 * A strained pass flies off line, to the side of the arms the ball hit, and long.
 * Rotates and stretches `target` around the ball.
 */
function shankTarget(ball: BallSim, p: PlayerSim, strain: number): void {
  if (strain <= 0) return;
  // Positive when the ball meets the player's left side: (cos yaw, -sin yaw) points to their left.
  const lateral = (ball.x - p.x) * Math.cos(p.yaw) - (ball.z - p.z) * Math.sin(p.yaw);
  const angle = strain * SHANK_MAX_ANGLE * (lateral < 0 ? -1 : 1);
  const stretch = 1 + strain * SHANK_MAX_STRETCH;
  const dx = (target.x - ball.x) * stretch;
  const dz = (target.z - ball.z) * stretch;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  target.x = ball.x + dx * cos + dz * sin;
  target.z = ball.z - dx * sin + dz * cos;
}

/** Clamps the aim point to a distance range from the ball, writing it into `target`. */
function clampTarget(ball: BallSim, p: PlayerSim, minDist: number, maxDist: number): number {
  let dx = p.aimX - ball.x;
  let dz = p.aimZ - ball.z;
  let dist = Math.hypot(dx, dz);
  if (dist < 1e-3) {
    dx = Math.sin(p.yaw);
    dz = Math.cos(p.yaw);
    dist = 1;
    if (minDist <= 0) {
      target.x = ball.x;
      target.z = ball.z;
      return 0;
    }
  }
  const clamped = Math.min(maxDist, Math.max(minDist, dist));
  target.x = ball.x + (dx / dist) * clamped;
  target.z = ball.z + (dz / dist) * clamped;
  return clamped;
}

/** Seconds a lob from `fromY` up to `apex` takes to come back down to `arrivalY`. */
function lobTime(fromY: number, apex: number, arrivalY: number): number {
  return Math.sqrt((2 * (apex - fromY)) / BALL_GRAVITY) + Math.sqrt((2 * Math.max(0, apex - arrivalY)) / BALL_GRAVITY);
}

/** Height of a lob (given apex) when it crosses the net plane, or +Infinity if it never crosses. */
function lobHeightAtNet(ball: BallSim, toZ: number, apex: number, arrivalY: number): number {
  if (ball.z < 0 === toZ < 0) return Number.POSITIVE_INFINITY;
  const vy = Math.sqrt(2 * BALL_GRAVITY * (apex - ball.y));
  const t = (Math.abs(ball.z) / Math.abs(ball.z - toZ)) * lobTime(ball.y, apex, arrivalY);
  return ball.y + vy * t - 0.5 * BALL_GRAVITY * t * t;
}

/**
 * Arc that comes down on (toX, toZ) at `arrivalY`: on the ground by default, higher for a fast set.
 * When the arc would hit the net it is raised, and if even the highest allowed arc cannot clear it,
 * the landing spot moves deeper (as close to the aim as physics allows).
 */
function applyLob(ball: BallSim, toX: number, toZ: number, apex: number, arrivalY = BALL_RADIUS): void {
  const minApex = Math.max(apex, ball.y + 0.5);
  let apexY = minApex;
  if (ball.z < 0 !== toZ < 0) {
    const dist = Math.hypot(toX - ball.x, toZ - ball.z) || 1;
    const dirX = (toX - ball.x) / dist;
    const dirZ = (toZ - ball.z) / dist;
    const baseX = toX;
    const baseZ = toZ;
    search: for (let extension = 0; extension <= MAX_TARGET_EXTENSION; extension += TARGET_EXTENSION_STEP) {
      toX = baseX + dirX * extension;
      toZ = baseZ + dirZ * extension;
      for (apexY = minApex; apexY <= Math.max(LOB_APEX_CAP, minApex); apexY += APEX_STEP) {
        if (lobHeightAtNet(ball, toZ, apexY, arrivalY) >= NET_HEIGHT + NET_CLEARANCE) break search;
      }
    }
  }
  const vy = Math.sqrt(2 * BALL_GRAVITY * (apexY - ball.y));
  const total = lobTime(ball.y, apexY, arrivalY);
  ball.vx = (toX - ball.x) / total;
  ball.vz = (toZ - ball.z) / total;
  ball.vy = vy;
}

/** Flight time of a straight drive covering the horizontal distance at `speed`. */
function driveTime(fromX: number, fromZ: number, toX: number, toZ: number, speed: number): number {
  return Math.max(0.05, Math.hypot(toX - fromX, toZ - fromZ) / speed);
}

/**
 * Height of a straight drive (spike, jump serve) from (fromX, fromY, fromZ) to the ground at
 * (toX, toZ) when it crosses the net plane, or +Infinity if it never crosses. Bots use it too.
 */
export function driveHeightAtNet(
  fromX: number,
  fromY: number,
  fromZ: number,
  toX: number,
  toZ: number,
  speed: number,
): number {
  if (fromZ < 0 === toZ < 0) return Number.POSITIVE_INFINITY;
  const time = driveTime(fromX, fromZ, toX, toZ, speed);
  const vy = (BALL_RADIUS - fromY) / time + 0.5 * BALL_GRAVITY * time;
  const t = (Math.abs(fromZ) / Math.abs(toZ - fromZ)) * time;
  return fromY + vy * t - 0.5 * BALL_GRAVITY * t * t;
}

/**
 * How a serve was timed: where the ball sits in the hit zone at contact, up or down, as a share of the
 * zone reach (-1..1). Positive above the zone center (a float serve hit early), negative below it (late).
 */
export function serveTiming(p: PlayerSim, kind: ServeKind, ballY: number): number {
  const zone = ROUND_ZONES[kind];
  return clampUnit((ballY - (p.y + zone.up)) / (zone.radius + BALL_RADIUS));
}

/** How far off the sweet spot a timing or side offset is, from 0 (inside it) to 1 (edge of the zone). */
function serveMissShare(offset: number): number {
  return Math.max(0, Math.abs(offset) - SERVE_SWEET_SPOT) / (1 - SERVE_SWEET_SPOT);
}

/**
 * Moves the serve target by the contact timing (see SERVE_SWEET_SPOT): long when the ball is met high
 * in the zone, short when low, and toward the side it sat on. Deterministic, so clients predict it.
 */
function missServe(
  ball: BallSim,
  p: PlayerSim,
  kind: ServeKind,
  miss: { long: number; short: number; side: number },
  scale: number,
): void {
  const timing = serveTiming(p, kind, ball.y);
  const depth = serveMissShare(timing) * (timing > 0 ? miss.long : -miss.short) * scale;
  // Sideways: the ball's offset from the zone center across the server's facing.
  const zone = ROUND_ZONES[kind];
  const fx = Math.sin(p.yaw);
  const fz = Math.cos(p.yaw);
  let sideX = ball.x - (p.x + fx * zone.forward);
  let sideZ = ball.z - (p.z + fz * zone.forward);
  const along = sideX * fx + sideZ * fz;
  sideX -= fx * along;
  sideZ -= fz * along;
  const sideOffset = Math.hypot(sideX, sideZ);
  const side =
    sideOffset > 1e-6 ? (serveMissShare(sideOffset / (zone.radius + BALL_RADIUS)) * miss.side * scale) / sideOffset : 0;
  // Along the aim line from the ball.
  const dist = Math.hypot(target.x - ball.x, target.z - ball.z) || 1;
  target.x += ((target.x - ball.x) / dist) * depth + sideX * side;
  target.z += ((target.z - ball.z) / dist) * depth + sideZ * side;
}

function clampUnit(value: number): number {
  return Math.max(-1, Math.min(1, value));
}

/**
 * A jump serve is hit from far behind the net, where a hard straight drive aimed short would hit
 * the tape: it lands deeper along the aim line instead, as close to the aim as clears the net. When
 * not even the deepest spot clears it, the aim is kept and the serve goes into the net.
 */
function deepenServeOverNet(ball: BallSim, speed: number): void {
  const dist = Math.hypot(target.x - ball.x, target.z - ball.z) || 1;
  const dirX = (target.x - ball.x) / dist;
  const dirZ = (target.z - ball.z) / dist;
  for (let extension = 0; extension <= MAX_TARGET_EXTENSION; extension += TARGET_EXTENSION_STEP) {
    const toX = target.x + dirX * extension;
    const toZ = target.z + dirZ * extension;
    const height = driveHeightAtNet(ball.x, ball.y, ball.z, toX, toZ, speed);
    if (height >= NET_HEIGHT + BALL_RADIUS + DRIVE_NET_CLEARANCE) {
      target.x = toX;
      target.z = toZ;
      return;
    }
  }
}

/** Fast, flat attack that lands on (toX, toZ) with the given horizontal speed. */
function applyDrive(ball: BallSim, toX: number, toZ: number, speed: number): void {
  const time = driveTime(ball.x, ball.z, toX, toZ, speed);
  ball.vx = (toX - ball.x) / time;
  ball.vz = (toZ - ball.z) / time;
  ball.vy = (BALL_RADIUS - ball.y) / time + 0.5 * BALL_GRAVITY * time;
}

/** Beaten block: the spike goes through the hands into the blocker's half, slowed and pushed off line. */
function applyBeatenBlock(ball: BallSim, blocker: PlayerSim): void {
  ball.vx = ball.vx * BEATEN_BLOCK_SPEED_KEPT + (ball.x - blocker.x) * BEATEN_BLOCK_DEFLECTION;
  ball.vy *= BEATEN_BLOCK_SPEED_KEPT;
  ball.vz *= BEATEN_BLOCK_SPEED_KEPT;
}

/**
 * Soft block: the ball pops up off the fingertips (or the arms and body) and keeps going into the
 * blocker's half, deeper the harder the spike.
 */
function applySoftBlock(ball: BallSim, blocker: PlayerSim): void {
  ball.vz = blocker.side * (1.5 + Math.abs(ball.vz) * SOFT_BLOCK_SPEED_KEPT);
  ball.vx *= 0.4;
  ball.vy = 3.5 + Math.abs(ball.vy) * 0.1;
  // Still at the net plane: lift it over the tape so it can cross into the blocker's half.
  if (ball.z * blocker.side < BALL_RADIUS) ball.y = Math.max(ball.y, NET_HEIGHT + BALL_RADIUS + 0.05);
}

/** Stuff block: send the ball steeply back down into the attacker's half. */
function applyBlock(ball: BallSim, blocker: PlayerSim): void {
  const towardAttacker = -blocker.side;
  ball.vz = towardAttacker * (BLOCK_REBOUND_BASE + Math.abs(ball.vz) * BLOCK_REBOUND_FACTOR);
  ball.vx *= 0.3;
  ball.vy = -(2.5 + Math.abs(ball.vy) * 0.3);
  if (ball.z * towardAttacker < BALL_RADIUS) {
    // The ball already passed the hands: put it back on the attacker's side, above the tape.
    ball.z = towardAttacker * (BALL_RADIUS + 0.02);
    ball.y = Math.max(ball.y, NET_HEIGHT + BALL_RADIUS + 0.02);
  }
}
