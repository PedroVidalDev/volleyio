import { TICK_RATE } from '@volleyio/shared';

const TICK_MS = 1000 / TICK_RATE;
/**
 * Offset jumps bigger than this (pause/resume, tab sleep) resync instantly instead of slewing.
 * So does a target that ran this far from the applied offset: after the main thread stalls (a
 * scene mounting) the first snapshot is processed late, and the queued ones then prove the real
 * offset in small steps; slewing that back would render the world a second behind for ~20 s.
 */
const RESYNC_THRESHOLD_MS = 250;
/** Per snapshot, how fast the "fastest path" estimate drifts toward later arrivals. */
const LATE_DRIFT = 0.01;
/** The applied clock may run at most this much faster/slower than real time while converging. */
const SLEW_RATE = 0.05;
/** Half-life of the jitter peaks used to size the interpolation buffer. */
const PEAK_HALF_LIFE_MS = 4000;
const INTERP_SAFETY_MS = 8;
const MIN_INTERP_DELAY_MS = 40;
const MAX_INTERP_DELAY_MS = 180;
/** Growing the buffer may slow render time to 70%; shrinking it only speeds it up by 5%. */
const INTERP_GROW_RATE = 0.3;
const INTERP_SHRINK_RATE = 0.05;

/**
 * Maps local `performance.now()` to the server tick timeline.
 *
 * - The offset tracks the fastest observed delivery path and is *slewed* (never jumps), so
 *   everything rendered from it moves continuously.
 * - The interpolation delay adapts to measured snapshot spacing + lateness, so remote entities
 *   always have two snapshots to blend between (no freeze-and-jump when the network hiccups).
 */
export class ServerClock {
  /** How far behind `serverNow` remote entities are rendered. */
  interpDelayMs = 60;
  private offset = 0;
  private targetOffset = 0;
  private synced = false;
  private lastTick = -1;
  private lastUpdateMs = -1;
  private gapPeakMs = TICK_MS * 2;
  private latePeakMs = 0;

  observe(serverTick: number, nowMs: number): void {
    const sample = serverTick * TICK_MS - nowMs;
    if (!this.synced || Math.abs(sample - this.targetOffset) > RESYNC_THRESHOLD_MS) {
      this.offset = sample;
      this.targetOffset = sample;
      this.synced = true;
      this.lastTick = serverTick;
      return;
    }
    if (sample > this.targetOffset) this.targetOffset = sample;
    else this.targetOffset += (sample - this.targetOffset) * LATE_DRIFT;

    this.latePeakMs = Math.max(this.latePeakMs, this.targetOffset - sample);
    if (serverTick > this.lastTick) {
      this.gapPeakMs = Math.max(this.gapPeakMs, (serverTick - this.lastTick) * TICK_MS);
      this.lastTick = serverTick;
    }
  }

  /** Advances the slewed offset and the adaptive interpolation delay. Call once per frame. */
  update(nowMs: number): void {
    if (this.lastUpdateMs < 0) this.lastUpdateMs = nowMs;
    const elapsed = Math.min(nowMs - this.lastUpdateMs, 250);
    this.lastUpdateMs = nowMs;
    if (!this.synced) return;

    const gap = this.targetOffset - this.offset;
    const maxSlew = elapsed * SLEW_RATE;
    if (Math.abs(gap) > RESYNC_THRESHOLD_MS) this.offset = this.targetOffset;
    else this.offset += Math.max(-maxSlew, Math.min(maxSlew, gap));

    const decay = Math.pow(0.5, elapsed / PEAK_HALF_LIFE_MS);
    this.gapPeakMs = Math.max(TICK_MS * 2, this.gapPeakMs * decay);
    this.latePeakMs *= decay;
    const target = Math.min(
      MAX_INTERP_DELAY_MS,
      Math.max(MIN_INTERP_DELAY_MS, this.gapPeakMs + this.latePeakMs + INTERP_SAFETY_MS),
    );
    const diff = target - this.interpDelayMs;
    this.interpDelayMs +=
      diff > 0 ? Math.min(diff, elapsed * INTERP_GROW_RATE) : Math.max(diff, -elapsed * INTERP_SHRINK_RATE);
  }

  get ready(): boolean {
    return this.synced;
  }

  /** Server time (ms on the tick timeline) as seen through the fastest delivery path. */
  serverNow(nowMs: number): number {
    return nowMs + this.offset;
  }
}

export function tickToMs(tick: number): number {
  return tick * TICK_MS;
}
