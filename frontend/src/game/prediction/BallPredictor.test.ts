import {
  BallMode,
  FIXED_DT,
  HitKind,
  PlayerAction,
  applyHit,
  createBall,
  createPlayerSim,
  hitZoneOverlap,
  stepBall,
  type BallSim,
} from '@volleyio/shared';
import { describe, expect, it } from 'vitest';

import { BallPredictor } from './BallPredictor';

const TICK_MS = FIXED_DT * 1000;
const FRAME_DT = 1 / 144;
const SNAPSHOT_EVERY_TICKS = 2;

/** Small deterministic PRNG so network jitter is reproducible. */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

interface ServerRun {
  /** Ball position per server tick (ground truth). */
  xs: number[];
  ys: number[];
  zs: number[];
  /** Snapshots: [tick, state copy]. */
  snapshots: Array<[number, BallSim]>;
}

/** Server ball flying back and forth, with abrupt "touches" at the given ticks. */
function runServer(ticks: number, touchTicks: number[], launch: Partial<BallSim> = {}): ServerRun {
  const ball = createBall();
  ball.mode = BallMode.Flight;
  Object.assign(ball, { x: 0, y: 1.2, z: -6, vx: 0.6, vy: 7, vz: 6 }, launch);
  const run: ServerRun = { xs: [], ys: [], zs: [], snapshots: [] };
  for (let tick = 0; tick < ticks; tick++) {
    if (tick > 0) stepBall(ball, FIXED_DT);
    if (touchTicks.includes(tick)) {
      // Sends it back up and the other way, like a pass.
      ball.vx = -ball.vx * 0.5;
      ball.vy = 6.5;
      ball.vz = -Math.sign(ball.vz || 1) * 7;
    }
    if (ball.y < 0.5) {
      ball.y = 0.5;
      ball.vy = 7;
    }
    run.xs.push(ball.x);
    run.ys.push(ball.y);
    run.zs.push(ball.z);
    if (tick % SNAPSHOT_EVERY_TICKS === 0) run.snapshots.push([tick, { ...ball }]);
  }
  return run;
}

function truthAt(run: ServerRun, timeMs: number): [number, number, number] {
  const f = Math.min(Math.max(timeMs / TICK_MS, 0), run.xs.length - 1);
  const a = Math.floor(f);
  const b = Math.min(a + 1, run.xs.length - 1);
  const t = f - a;
  return [
    run.xs[a] + (run.xs[b] - run.xs[a]) * t,
    run.ys[a] + (run.ys[b] - run.ys[a]) * t,
    run.zs[a] + (run.zs[b] - run.zs[a]) * t,
  ];
}

interface PlaybackResult {
  maxError: number;
  /** Largest frame-to-frame change in rendered velocity (m/s): visible as a jolt/teleport. */
  maxVelocityJump: number;
  errorsAfterTouches: number[];
}

/**
 * Plays the server run back on a client: snapshots arrive with latency + jitter, the client
 * renders at 144fps at `serverNow + renderOffsetMs` (negative = interpolated past).
 */
function playBack(run: ServerRun, renderOffsetMs: number, touchTicks: number[], seed = 7): PlaybackResult {
  const random = rng(seed);
  const deliveries = run.snapshots.map(([tick, state]) => ({
    at: tick * TICK_MS + 10 + random() * 30,
    tick,
    state,
  }));
  deliveries.sort((a, b) => a.at - b.at);

  const ball = new BallPredictor();
  let next = 0;
  let maxError = 0;
  let maxVelocityJump = 0;
  let prev: [number, number, number] | undefined;
  let prevVelocity: [number, number, number] | undefined;
  const errorsAfterTouches = touchTicks.map(() => 0);
  const endMs = (run.xs.length - 10) * TICK_MS;

  for (let now = 0; now < endMs; now += FRAME_DT * 1000) {
    while (next < deliveries.length && deliveries[next].at <= now) {
      ball.push(deliveries[next].state, deliveries[next].tick);
      next++;
    }
    if (next === 0) continue;
    const renderTime = now - 10 + renderOffsetMs;
    if (renderTime < 100) continue;
    ball.update(renderTime, FRAME_DT, null);
    const r = ball.render;
    const truth = truthAt(run, renderTime);
    const error = Math.hypot(r.x - truth[0], r.y - truth[1], r.z - truth[2]);
    maxError = Math.max(maxError, error);
    touchTicks.forEach((tick, i) => {
      const since = renderTime - tick * TICK_MS;
      if (since > 400 && since < 410) errorsAfterTouches[i] = Math.max(errorsAfterTouches[i], error);
    });
    if (prev) {
      const v: [number, number, number] = [
        (r.x - prev[0]) / FRAME_DT,
        (r.y - prev[1]) / FRAME_DT,
        (r.z - prev[2]) / FRAME_DT,
      ];
      if (prevVelocity) {
        maxVelocityJump = Math.max(
          maxVelocityJump,
          Math.hypot(v[0] - prevVelocity[0], v[1] - prevVelocity[1], v[2] - prevVelocity[2]),
        );
      }
      prevVelocity = v;
    }
    prev = [r.x, r.y, r.z];
  }
  return { maxError, maxVelocityJump, errorsAfterTouches };
}

describe('BallPredictor', () => {
  it('follows the authoritative ball exactly when rendered in the interpolated past', () => {
    const touches = [70, 160, 250];
    const run = runServer(330, touches);
    const result = playBack(run, -70, touches);
    // Linear interpolation only cuts the corner of a touch by a few centimeters.
    expect(result.maxError).toBeLessThan(0.12);
    // A touch is a real velocity change (~14 m/s); nothing beyond that may show up as a jolt.
    expect(result.maxVelocityJump).toBeLessThan(16);
  });

  it('is exact and jitter-free when extrapolating a free flight (no touches)', () => {
    // A tall lob that stays airborne on one side for the whole run (no net, no floor).
    const run = runServer(180, [], { vy: 16, vz: 0.5 });
    const result = playBack(run, 40, []);
    expect(result.maxError).toBeLessThan(0.01);
    // Only gravity changes the velocity: 10 m/s² over a frame is ~0.07 m/s.
    expect(result.maxVelocityJump).toBeLessThan(0.5);
  });

  it('absorbs late-revealed touches without teleporting when rendering in the present', () => {
    const touches = [70, 160, 250];
    const run = runServer(330, touches);
    const result = playBack(run, 40, touches);
    // The correction is blended, never a jump: velocity changes stay far below a teleport.
    expect(result.maxVelocityJump).toBeLessThan(40);
    for (const error of result.errorsAfterTouches) expect(error).toBeLessThan(0.05);
  });

  it('predicts a local touch instantly and is confirmed by the server without a correction', () => {
    const run = runServer(120, []);
    // Find a tick where the ball is descending through bump height.
    const touchTick = run.ys.findIndex((y, i) => i > 10 && y < 1.1 && y < run.ys[i - 1]);
    expect(touchTick).toBeGreaterThan(0);

    const player = createPlayerSim(1);
    player.x = run.xs[touchTick];
    player.z = run.zs[touchTick] - 0.45;
    player.yaw = 0;
    player.aimX = 0;
    player.aimZ = 5;
    player.action = PlayerAction.Bump;
    player.actionTime = 0.05;
    expect(
      hitZoneOverlap(player, HitKind.Bump, run.xs[touchTick], run.ys[touchTick], run.zs[touchTick]),
    ).toBeGreaterThanOrEqual(0);

    // Server applies the same touch on the same tick.
    const confirmed = runServer(touchTick + 1, []);
    const server: BallSim = { ...confirmed.snapshots[confirmed.snapshots.length - 1][1] };
    for (let t = confirmed.snapshots[confirmed.snapshots.length - 1][0]; t < touchTick; t++) stepBall(server, FIXED_DT);
    applyHit(server, player, HitKind.Bump, false, hitZoneOverlap(player, HitKind.Bump, server.x, server.y, server.z));

    const ball = new BallPredictor();
    for (const [tick, state] of run.snapshots) if (tick <= touchTick - 4) ball.push(state, tick);
    const touchTime = touchTick * TICK_MS;
    expect(ball.predictLocalHit(touchTime, player, HitKind.Bump, false)).toBe(true);

    ball.update(touchTime + 50, FRAME_DT, null);
    expect(ball.render.y).toBeGreaterThan(run.ys[touchTick]); // already going back up

    const before = { ...ball.render };
    const after = { ...server };
    for (let i = 0; i < 3; i++) stepBall(after, FIXED_DT);
    ball.push(after, touchTick + 3);
    ball.update(touchTime + 50, 0, null);
    expect(Math.hypot(ball.render.x - before.x, ball.render.y - before.y, ball.render.z - before.z)).toBeLessThan(0.02);
  });
});
