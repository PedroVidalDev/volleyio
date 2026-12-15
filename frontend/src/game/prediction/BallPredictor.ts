import {
  BallEvent,
  BallMode,
  FIXED_DT,
  copyBall,
  createBall,
  createTrajectory,
  predictTrajectory,
  stepBall,
  type BallView,
  type TrajectoryPrediction,
} from '@volleyio/shared';

import { dampFactor } from '@/utils/math';

import { tickToMs } from './ServerClock';

const TICK_MS = FIXED_DT * 1000;
const MAX_CATCH_UP_TICKS = 8;
const SNAP_DISTANCE = 3;
const ERROR_DECAY_RATE = 12;

/**
 * Keeps a local copy of the ball simulated with the shared deterministic physics, re-synced on
 * every server snapshot. The ball is rendered at "server present" (not interpolated in the past),
 * so local touches feel immediate, and its predicted path drives the landing indicator.
 */
export class BallPredictor {
  readonly sim = createBall();
  readonly trajectory: TrajectoryPrediction = createTrajectory();
  readonly render = { x: 0, y: 0, z: 0 };
  private readonly authoritative = createBall();
  private simTimeMs = 0;
  private landed = false;
  private errorX = 0;
  private errorY = 0;
  private errorZ = 0;

  onSnapshot(view: BallView, tick: number, serverNowMs: number): void {
    const a = this.authoritative;
    a.x = view.x;
    a.y = view.y;
    a.z = view.z;
    a.vx = view.vx;
    a.vy = view.vy;
    a.vz = view.vz;
    a.mode = view.mode as BallMode;

    let timeMs = tickToMs(tick);
    let landed = false;
    if (a.mode === BallMode.Flight) {
      const behind = Math.min(MAX_CATCH_UP_TICKS, Math.max(0, Math.floor((serverNowMs - timeMs) / TICK_MS)));
      for (let i = 0; i < behind && !landed; i++) {
        landed = (stepBall(a, FIXED_DT) & BallEvent.Ground) !== 0;
        timeMs += TICK_MS;
      }
    }

    if (this.sim.mode === BallMode.Flight && a.mode === BallMode.Flight) {
      this.errorX += this.render.x - a.x;
      this.errorY += this.render.y - a.y;
      this.errorZ += this.render.z - a.z;
      if (Math.hypot(this.errorX, this.errorY, this.errorZ) > SNAP_DISTANCE) this.clearError();
    } else {
      this.clearError();
    }
    copyBall(a, this.sim);
    this.simTimeMs = timeMs;
    this.landed = landed;
    predictTrajectory(this.sim, this.trajectory);
  }

  /** Advances the local ball to `serverNowMs` and updates the smoothed render position. */
  advance(serverNowMs: number, dt: number): void {
    const s = this.sim;
    if (s.mode === BallMode.Flight && !this.landed) {
      let stepped = false;
      while (this.simTimeMs + TICK_MS <= serverNowMs && !this.landed) {
        this.landed = (stepBall(s, FIXED_DT) & BallEvent.Ground) !== 0;
        this.simTimeMs += TICK_MS;
        stepped = true;
      }
      if (stepped) predictTrajectory(s, this.trajectory);
    }

    const decay = 1 - dampFactor(ERROR_DECAY_RATE, dt);
    this.errorX *= decay;
    this.errorY *= decay;
    this.errorZ *= decay;

    // Sub-tick extrapolation keeps motion smooth on displays faster than 60Hz.
    const partial = s.mode === BallMode.Flight && !this.landed ? (serverNowMs - this.simTimeMs) / 1000 : 0;
    const p = Math.min(Math.max(partial, 0), FIXED_DT);
    this.render.x = s.x + s.vx * p + this.errorX;
    this.render.y = Math.max(s.y + s.vy * p + this.errorY, 0.05);
    this.render.z = s.z + s.vz * p + this.errorZ;
  }

  private clearError(): void {
    this.errorX = 0;
    this.errorY = 0;
    this.errorZ = 0;
  }
}
