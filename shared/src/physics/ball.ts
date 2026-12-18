import { COURT_HALF_WIDTH, NET_HALF_WIDTH, NET_HEIGHT } from '../constants/court.js';
import { BALL_GRAVITY, BALL_RADIUS, NET_BODY_RESTITUTION, NET_TAPE_RESTITUTION } from '../constants/physics.js';
import { BallEvent, BallMode, type BallSim } from '../types/ball.js';

export function createBall(): BallSim {
  return { x: 0, y: BALL_RADIUS, z: 0, vx: 0, vy: 0, vz: 0, mode: BallMode.Dead, pace: 1, force: 0 };
}

export function copyBall(from: BallSim, to: BallSim): BallSim {
  to.x = from.x;
  to.y = from.y;
  to.z = from.z;
  to.vx = from.vx;
  to.vy = from.vy;
  to.vz = from.vz;
  to.mode = from.mode;
  to.pace = from.pace;
  to.force = from.force;
  return to;
}

/**
 * Advances a ball in flight by one fixed step: gravity, net (body + top tape) and ground. The ball's
 * pace scales its time, so a faster rally follows the same paths, only quicker.
 * Returns BallEvent flags. Pure and deterministic: used by the server, the client and the bots.
 */
export function stepBall(ball: BallSim, dt: number): number {
  if (ball.mode !== BallMode.Flight) return 0;

  const prevX = ball.x;
  const prevY = ball.y;
  const prevZ = ball.z;

  const t = dt * ball.pace;
  ball.vy -= BALL_GRAVITY * t;
  ball.x += ball.vx * t;
  ball.y += ball.vy * t;
  ball.z += ball.vz * t;

  let events = 0;
  const crossed = prevZ < 0 !== ball.z < 0;
  if (crossed) {
    const t = prevZ / (prevZ - ball.z);
    const crossX = prevX + (ball.x - prevX) * t;
    const crossY = prevY + (ball.y - prevY) * t;
    if (Math.abs(crossX) <= NET_HALF_WIDTH && crossY < NET_HEIGHT) {
      // Went through the net body between two ticks: bounce it back to where it came from.
      ball.x = crossX;
      ball.y = crossY;
      ball.z = prevZ < 0 ? -BALL_RADIUS : BALL_RADIUS;
      bounceOffNetBody(ball);
      events |= BallEvent.NetHit;
    } else {
      events |= BallEvent.CrossedNet;
      if (Math.abs(crossX) > COURT_HALF_WIDTH) events |= BallEvent.CrossedOutside;
    }
  }

  if ((events & BallEvent.NetHit) === 0) {
    events |= resolveNetContact(ball, prevZ);
  }

  if (ball.y <= BALL_RADIUS) {
    ball.y = BALL_RADIUS;
    events |= BallEvent.Ground;
  }
  return events;
}

function bounceOffNetBody(ball: BallSim): void {
  ball.vz = -ball.vz * NET_BODY_RESTITUTION;
  ball.vx *= 0.6;
  if (ball.vy > 0) ball.vy *= 0.5;
}

/** Overlap tests against the net: the top tape is a horizontal cylinder, the band below is a plane. */
function resolveNetContact(ball: BallSim, prevZ: number): number {
  if (Math.abs(ball.x) > NET_HALF_WIDTH) return 0;
  const r = BALL_RADIUS;
  const dy = ball.y - NET_HEIGHT;

  if (dy > 0) {
    const distSq = dy * dy + ball.z * ball.z;
    if (distSq >= r * r) return 0;
    const dist = Math.sqrt(distSq);
    const ny = dist > 1e-5 ? dy / dist : 1;
    const nz = dist > 1e-5 ? ball.z / dist : 0;
    ball.y = NET_HEIGHT + ny * r;
    ball.z = nz * r;
    const normalSpeed = ball.vy * ny + ball.vz * nz;
    if (normalSpeed >= 0) return 0;
    const impulse = (1 + NET_TAPE_RESTITUTION) * normalSpeed;
    ball.vy -= impulse * ny;
    ball.vz -= impulse * nz;
    return BallEvent.NetHit;
  }

  if (Math.abs(ball.z) >= r) return 0;
  const side = ball.z !== 0 ? Math.sign(ball.z) : prevZ < 0 ? -1 : 1;
  ball.z = side * r;
  if (ball.vz * side >= 0) return 0;
  bounceOffNetBody(ball);
  return BallEvent.NetHit;
}
