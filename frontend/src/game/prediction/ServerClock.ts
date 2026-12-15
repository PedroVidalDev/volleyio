import { TICK_RATE } from '@volleyio/shared';

const TICK_MS = 1000 / TICK_RATE;
/** Offsets drifting slower than this get smoothed; bigger jumps (pause/resume) resync instantly. */
const RESYNC_THRESHOLD_MS = 250;
const SMOOTHING = 0.02;

/**
 * Maps local `performance.now()` to the server tick timeline, tracking the fastest observed path
 * (snapshots that arrive early pull the estimate up immediately, late ones only nudge it).
 */
export class ServerClock {
  private offset = 0;
  private synced = false;

  observe(serverTick: number, nowMs: number): void {
    const offset = serverTick * TICK_MS - nowMs;
    if (!this.synced || offset > this.offset || offset < this.offset - RESYNC_THRESHOLD_MS) {
      this.offset = offset;
      this.synced = true;
      return;
    }
    this.offset += (offset - this.offset) * SMOOTHING;
  }

  serverNow(nowMs: number): number {
    return nowMs + this.offset;
  }
}

export function tickToMs(tick: number): number {
  return tick * TICK_MS;
}
