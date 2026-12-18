import {
  BALL_GRAVITY,
  BALL_RADIUS,
  BallEvent,
  BallMode,
  FIXED_DT,
  applyHit,
  copyBall,
  createBall,
  createTrajectory,
  hitZoneOverlap,
  predictTrajectory,
  stepBall,
  type BallSim,
  type BallView,
  type HitKind,
  type PlayerSim,
  type TrajectoryPrediction,
} from '@volleyio/shared';

import { dampFactor } from '@/utils/math';

import { tickToMs } from './ServerClock';

const TICK_MS = FIXED_DT * 1000;
const CAPACITY = 64;
const MAX_EXTRAPOLATION_MS = 400;
/** Corrections bigger than this are real teleports (new rally): snap instead of blending. */
const SNAP_DISTANCE = 3;
const ERROR_DECAY_RATE = 9;
/** A predicted local touch the server never confirms within this window is dropped. */
const LOCAL_HIT_TIMEOUT_MS = 300;
/** Velocity change between snapshots that gravity cannot explain = a touch or net hit. */
const VELOCITY_JUMP = 0.6;
const OWN_SIDE_TOLERANCE = 0.3;
const MIN_RENDER_Y = BALL_RADIUS * 0.6;

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/**
 * The ball as a timeline: authoritative snapshots are buffered and the ball can be evaluated at
 * any render time, interpolating between snapshots in the past and extrapolating with the shared
 * deterministic physics beyond the newest one. Whenever new data changes the answer for the time
 * already on screen, the difference becomes a decaying visual offset, so the rendered ball never
 * jumps. The local player's touches are predicted immediately and confirmed by the server later.
 */
export class BallPredictor {
  readonly render: Vec3 = { x: 0, y: 0, z: 0 };
  readonly trajectory: TrajectoryPrediction = createTrajectory();
  /** Ball mode at the current render time. */
  mode: BallMode = BallMode.Held;
  renderTimeMs = 0;
  /** Server-timeline time at which the predicted trajectory reaches the floor. */
  landingTimeMs = 0;
  /** Where the last locally predicted touch met the ball. */
  readonly localHitPoint: Vec3 = { x: 0, y: 0, z: 0 };

  private readonly times = new Float64Array(CAPACITY);
  private readonly states: BallSim[] = Array.from({ length: CAPACITY }, () => createBall());
  private head = 0;
  private count = 0;

  private readonly extra = createBall();
  /** `extra` stepped one more tick, to interpolate inside a tick exactly like the physics moves. */
  private readonly extraNext = createBall();
  private extraNextValid = false;
  private extraBase: BallSim | undefined;
  private extraSerial = -1;
  private extraTimeMs = 0;
  private extraLanded = false;
  private serial = 0;

  private readonly localHit = createBall();
  private localHitActive = false;
  private localHitTimeMs = 0;

  private readonly raw: Vec3 = { x: 0, y: 0, z: 0 };
  private rawMode: BallMode = BallMode.Held;
  private hasRaw = false;
  private readonly probe: Vec3 = { x: 0, y: 0, z: 0 };
  private readonly stateProbe: Vec3 = { x: 0, y: 0, z: 0 };
  private readonly scratch = createBall();
  private errorX = 0;
  private errorY = 0;
  private errorZ = 0;

  /** Adds an authoritative snapshot (server tick timeline). */
  push(view: BallView, tick: number): void {
    const time = tickToMs(tick);
    const previous = this.count > 0 ? this.states[this.index(this.count - 1)] : undefined;
    const previousTime = this.count > 0 ? this.times[this.index(this.count - 1)] : 0;
    if (previous && time <= previousTime) return;

    const slot = this.index(this.count);
    if (this.count < CAPACITY) this.count++;
    else this.head = (this.head + 1) % CAPACITY;
    const s = this.states[slot];
    s.x = view.x;
    s.y = view.y;
    s.z = view.z;
    s.vx = view.vx;
    s.vy = view.vy;
    s.vz = view.vz;
    s.mode = view.mode as BallMode;
    s.pace = view.pace;
    s.force = view.force;
    this.times[slot] = time;
    this.serial++;

    if (this.localHitActive) {
      const touched = previous !== undefined && this.isDiscontinuous(previous, s, (time - previousTime) / 1000);
      const confirmed = touched && time >= this.localHitTimeMs - 3 * TICK_MS;
      if (confirmed || time > this.localHitTimeMs + LOCAL_HIT_TIMEOUT_MS) this.localHitActive = false;
    }
    this.reanchor();
    this.refreshTrajectory();
  }

  /**
   * Predicts the local player's touch at `timeMs` (the server time its input will be processed).
   * Returns true when the ball is inside the player's hit zone and the touch was applied locally.
   */
  predictLocalHit(timeMs: number, player: PlayerSim, kind: HitKind, isServe: boolean): boolean {
    if (this.count === 0 || this.stateAt(timeMs, this.scratch) !== BallMode.Flight) return false;
    const ball = this.scratch;
    if (!isServe && ball.z * player.side < -OWN_SIDE_TOLERANCE) return false;
    const overlap = hitZoneOverlap(player, kind, ball.x, ball.y, ball.z);
    if (overlap < 0) return false;
    copyPosition(ball, this.localHitPoint);
    applyHit(ball, player, kind, isServe, overlap);
    copyBall(ball, this.localHit);
    this.localHitTimeMs = timeMs;
    this.localHitActive = true;
    this.serial++;
    this.reanchor();
    this.refreshTrajectory();
    return true;
  }

  /**
   * Moves the rendered ball to `renderTimeMs`. While the ball is held, `heldAnchor` (the
   * server's rendered hand) is used instead of the snapshot so it stays glued to the hand.
   */
  update(renderTimeMs: number, dt: number, heldAnchor: Vec3 | null): void {
    this.renderTimeMs = renderTimeMs;
    const mode = this.evaluate(renderTimeMs, this.probe);
    if (mode === BallMode.Held && heldAnchor) {
      this.probe.x = heldAnchor.x;
      this.probe.y = heldAnchor.y;
      this.probe.z = heldAnchor.z;
    }
    if (mode === BallMode.Held) {
      this.clearError();
    } else if (this.hasRaw && this.rawMode === BallMode.Held) {
      // The toss leaves the hand smoothly instead of popping to the server's toss start.
      this.addError(this.raw.x - this.probe.x, this.raw.y - this.probe.y, this.raw.z - this.probe.z);
    }
    this.raw.x = this.probe.x;
    this.raw.y = this.probe.y;
    this.raw.z = this.probe.z;
    this.rawMode = mode;
    this.hasRaw = true;
    this.mode = mode;

    const decay = 1 - dampFactor(ERROR_DECAY_RATE, dt);
    this.errorX *= decay;
    this.errorY *= decay;
    this.errorZ *= decay;
    this.render.x = this.raw.x + this.errorX;
    this.render.y = Math.max(this.raw.y + this.errorY, MIN_RENDER_Y);
    this.render.z = this.raw.z + this.errorZ;
  }

  // ---------------------------------------------------------------- evaluation

  /** Position at time `t` (ms) into `out`; returns the ball mode at that time. */
  private evaluate(t: number, out: Vec3): BallMode {
    if (this.count === 0) {
      out.x = 0;
      out.y = 0;
      out.z = 0;
      return BallMode.Held;
    }
    if (this.localHitActive && t >= this.localHitTimeMs) {
      return this.extrapolate(this.localHit, this.localHitTimeMs, t, out);
    }
    const newest = this.index(this.count - 1);
    if (t >= this.times[newest]) return this.extrapolate(this.states[newest], this.times[newest], t, out);

    for (let n = this.count - 2; n >= 0; n--) {
      const a = this.index(n);
      if (this.times[a] > t) continue;
      const b = this.index(n + 1);
      const sa = this.states[a];
      const sb = this.states[b];
      if (sa.mode !== BallMode.Flight) {
        copyPosition(sa, out);
        return sa.mode;
      }
      const f = (t - this.times[a]) / (this.times[b] - this.times[a]);
      out.x = sa.x + (sb.x - sa.x) * f;
      out.y = sa.y + (sb.y - sa.y) * f;
      out.z = sa.z + (sb.z - sa.z) * f;
      return BallMode.Flight;
    }
    const oldest = this.states[this.index(0)];
    copyPosition(oldest, out);
    return oldest.mode;
  }

  /** Full ball state (tick-aligned) at a future time `t`, used for local touch prediction. */
  private stateAt(t: number, out: BallSim): BallMode {
    const newest = this.index(this.count - 1);
    let base: BallSim;
    let baseTime: number;
    if (this.localHitActive && t >= this.localHitTimeMs) {
      base = this.localHit;
      baseTime = this.localHitTimeMs;
    } else if (t >= this.times[newest]) {
      base = this.states[newest];
      baseTime = this.times[newest];
    } else {
      return BallMode.Dead; // already in the authoritative past: never predict there
    }
    if (this.extrapolate(base, baseTime, t, this.stateProbe) !== BallMode.Flight) return base.mode;
    copyBall(this.extra, out);
    out.mode = this.extraLanded ? BallMode.Dead : BallMode.Flight;
    return out.mode;
  }

  private extrapolate(base: BallSim, baseTime: number, t: number, out: Vec3): BallMode {
    if (base.mode !== BallMode.Flight) {
      copyPosition(base, out);
      return base.mode;
    }
    if (this.extraBase !== base || this.extraSerial !== this.serial || this.extraTimeMs > t) {
      copyBall(base, this.extra);
      this.extraBase = base;
      this.extraSerial = this.serial;
      this.extraTimeMs = baseTime;
      this.extraLanded = false;
      this.extraNextValid = false;
    }
    const limit = Math.min(t, baseTime + MAX_EXTRAPOLATION_MS);
    while (!this.extraLanded && this.extraTimeMs + TICK_MS <= limit) {
      this.extraLanded = (stepBall(this.extra, FIXED_DT) & BallEvent.Ground) !== 0;
      this.extraTimeMs += TICK_MS;
      this.extraNextValid = false;
    }
    const f = this.extraLanded ? 0 : Math.min(Math.max(limit - this.extraTimeMs, 0), TICK_MS) / TICK_MS;
    if (f <= 0) {
      copyPosition(this.extra, out);
      return BallMode.Flight;
    }
    if (!this.extraNextValid) {
      copyBall(this.extra, this.extraNext);
      stepBall(this.extraNext, FIXED_DT);
      this.extraNextValid = true;
    }
    out.x = this.extra.x + (this.extraNext.x - this.extra.x) * f;
    out.y = this.extra.y + (this.extraNext.y - this.extra.y) * f;
    out.z = this.extra.z + (this.extraNext.z - this.extra.z) * f;
    return BallMode.Flight;
  }

  // ---------------------------------------------------------------- continuity

  /** New data changed what the current render time evaluates to: absorb the jump into the offset. */
  private reanchor(): void {
    if (!this.hasRaw || this.rawMode === BallMode.Held) return;
    const mode = this.evaluate(this.renderTimeMs, this.probe);
    if (mode === BallMode.Held) return;
    this.addError(this.raw.x - this.probe.x, this.raw.y - this.probe.y, this.raw.z - this.probe.z);
    this.raw.x = this.probe.x;
    this.raw.y = this.probe.y;
    this.raw.z = this.probe.z;
  }

  private addError(dx: number, dy: number, dz: number): void {
    this.errorX += dx;
    this.errorY += dy;
    this.errorZ += dz;
    if (Math.hypot(this.errorX, this.errorY, this.errorZ) > SNAP_DISTANCE) this.clearError();
  }

  private clearError(): void {
    this.errorX = 0;
    this.errorY = 0;
    this.errorZ = 0;
  }

  private refreshTrajectory(): void {
    const base = this.localHitActive ? this.localHit : this.states[this.index(this.count - 1)];
    const baseTime = this.localHitActive ? this.localHitTimeMs : this.times[this.index(this.count - 1)];
    if (base.mode !== BallMode.Flight) {
      this.trajectory.count = 0;
      this.trajectory.landed = false;
      return;
    }
    predictTrajectory(base, this.trajectory);
    this.landingTimeMs = baseTime + this.trajectory.count * TICK_MS;
  }

  private isDiscontinuous(a: BallSim, b: BallSim, dtSeconds: number): boolean {
    if (a.mode !== b.mode) return true;
    if (b.mode !== BallMode.Flight) return false;
    const dvy = b.vy - (a.vy - BALL_GRAVITY * dtSeconds * a.pace);
    return Math.abs(b.vx - a.vx) + Math.abs(b.vz - a.vz) + Math.abs(dvy) > VELOCITY_JUMP;
  }

  private index(n: number): number {
    return (this.head + n) % CAPACITY;
  }
}

function copyPosition(from: Vec3, to: Vec3): void {
  to.x = from.x;
  to.y = from.y;
  to.z = from.z;
}
