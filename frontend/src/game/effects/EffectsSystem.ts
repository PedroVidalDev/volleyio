import { HitKind, type TouchEvent } from '@volleyio/shared';

import { tickToMs } from '../prediction/ServerClock';

export const BURST_POOL_SIZE = 8;
export const PARTICLES_PER_BURST = 8;
/** Seconds a burst stays on screen. */
export const BURST_LIFETIME = 0.5;
const MAX_PENDING = 16;
/** A server touch that matches a locally predicted one (same team, close in time) is not shown twice. */
const DUPLICATE_WINDOW_MS = 150;
/** Server touches never wait longer than this for the ball's render time to catch up. */
const MAX_HOLD_MS = 400;

export const BurstKind = {
  Bump: 0,
  Spike: 1,
  Block: 2,
  Dig: 3,
  Dust: 4,
} as const;
export type BurstKind = (typeof BurstKind)[keyof typeof BurstKind];

interface Burst {
  active: boolean;
  kind: BurstKind;
  age: number;
  x: number;
  y: number;
  z: number;
  /** Random per-burst rotation so repeated bursts do not look identical. */
  spin: number;
}

interface PendingTouch {
  timeMs: number;
  heldMs: number;
  event: TouchEvent;
}

function burstKindOf(kind: HitKind): BurstKind {
  switch (kind) {
    case HitKind.Spike:
      return BurstKind.Spike;
    case HitKind.Block:
      return BurstKind.Block;
    case HitKind.Dig:
      return BurstKind.Dig;
    default:
      return BurstKind.Bump;
  }
}

/**
 * Mutable, allocation-free pool of cartoon hit bursts plus the "impact" pulse the ball uses for
 * its squash. Server touch events wait until the ball's render time reaches them, so a burst
 * appears exactly when the ball is touched on screen (not when the packet arrived).
 */
export class EffectsSystem {
  readonly bursts: Burst[] = Array.from({ length: BURST_POOL_SIZE }, () => ({
    active: false,
    kind: BurstKind.Bump,
    age: 0,
    x: 0,
    y: 0,
    z: 0,
    spin: 0,
  }));
  /** 1 right after a touch, decaying to 0: drives the ball squash. */
  ballImpact = 0;
  ballImpactKind: BurstKind = BurstKind.Bump;
  /** Called whenever a burst appears (hit sounds play in sync with the visuals). */
  onBurst: ((kind: BurstKind) => void) | null = null;

  private readonly pending: PendingTouch[] = Array.from({ length: MAX_PENDING }, () => ({
    timeMs: 0,
    heldMs: 0,
    event: { tick: 0, kind: HitKind.Bump, team: 0, x: 0, y: 0, z: 0 },
  }));
  private pendingCount = 0;
  private nextBurst = 0;
  private localTouchTimeMs = Number.NEGATIVE_INFINITY;
  private localTouchTeam = -1;

  /** A touch the local client predicted (shown immediately). */
  spawnLocalTouch(kind: HitKind, team: number, timeMs: number, x: number, y: number, z: number): void {
    this.localTouchTimeMs = timeMs;
    this.localTouchTeam = team;
    this.spawn(burstKindOf(kind), x, y, z);
  }

  /** A touch broadcast by the server; shown once the ball render time reaches it. */
  queueServerTouch(event: TouchEvent): void {
    const timeMs = tickToMs(event.tick);
    if (event.team === this.localTouchTeam && Math.abs(timeMs - this.localTouchTimeMs) < DUPLICATE_WINDOW_MS) return;
    if (this.pendingCount === MAX_PENDING) return;
    const slot = this.pending[this.pendingCount++];
    slot.timeMs = timeMs;
    slot.heldMs = 0;
    Object.assign(slot.event, event);
  }

  spawnDust(x: number, z: number): void {
    this.spawn(BurstKind.Dust, x, 0.05, z);
  }

  update(dt: number, ballRenderTimeMs: number): void {
    for (let i = this.pendingCount - 1; i >= 0; i--) {
      const slot = this.pending[i];
      slot.heldMs += dt * 1000;
      if (ballRenderTimeMs < slot.timeMs && slot.heldMs < MAX_HOLD_MS) continue;
      const e = slot.event;
      this.spawn(burstKindOf(e.kind), e.x, e.y, e.z);
      // Swap-remove keeps the pool allocation-free.
      const last = this.pending[--this.pendingCount];
      this.pending[this.pendingCount] = slot;
      this.pending[i] = last;
    }
    for (const burst of this.bursts) {
      if (!burst.active) continue;
      burst.age += dt;
      if (burst.age > BURST_LIFETIME) burst.active = false;
    }
    this.ballImpact = Math.max(0, this.ballImpact - dt * 6);
  }

  private spawn(kind: BurstKind, x: number, y: number, z: number): void {
    const burst = this.bursts[this.nextBurst];
    this.nextBurst = (this.nextBurst + 1) % BURST_POOL_SIZE;
    burst.active = true;
    burst.kind = kind;
    burst.age = 0;
    burst.x = x;
    burst.y = y;
    burst.z = z;
    burst.spin = Math.random() * Math.PI * 2;
    this.onBurst?.(kind);
    if (kind !== BurstKind.Dust) {
      this.ballImpact = 1;
      this.ballImpactKind = kind;
    }
  }
}
