import { describe, expect, it } from 'vitest';

import { ServerClock, tickToMs } from './ServerClock';

/** Snapshots carry every second tick (30 Hz), like the server broadcast. */
const SEND_EVERY_TICKS = 2;
const SNAPSHOT_MS = tickToMs(SEND_EVERY_TICKS);

describe('ServerClock', () => {
  it('catches up at once when snapshots queued behind a main-thread stall prove the real offset', () => {
    const clock = new ServerClock();
    let now = 1000;
    let tick = 0;
    for (let i = 0; i < 30; i++) {
      tick += SEND_EVERY_TICKS;
      now += SNAPSHOT_MS;
      clock.observe(tick, now);
      clock.update(now);
    }

    // The page freezes for 900 ms (a scene mounting) while the server keeps sending: the first
    // snapshot is handled late, then the whole queue is handled in the same instant.
    const stallMs = 900;
    now += stallMs;
    const queued = Math.round(stallMs / SNAPSHOT_MS);
    for (let i = 0; i < queued; i++) {
      tick += SEND_EVERY_TICKS;
      clock.observe(tick, now);
    }
    now += 16;
    clock.update(now);

    expect(tickToMs(tick) - clock.serverNow(now)).toBeLessThan(SNAPSHOT_MS * 2);
  });
});
