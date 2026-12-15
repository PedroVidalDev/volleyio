/** Ball fully on the local player's timeline when closer than this (m)... */
const NEAR_DISTANCE = 3.5;
/** ...and fully on the remote (interpolated) timeline when farther than this. */
const FAR_DISTANCE = 8;
/** Max change of the blend weight per second: the ball's clock speeds up/slows down at most ~15%. */
const BLEND_RATE = 1.5;
/** Backward jumps larger than this are clock resyncs (pause/resume) and are allowed. */
const RESYNC_MS = 250;

/**
 * Chooses the ball's render time. Remote players are drawn in the interpolated past, the local
 * player in its predicted present. Near remote players the ball shares their timeline (their
 * touches line up with their arms); approaching the local player it slides to the present (what
 * the local player sees is exactly what the server will test against their inputs).
 */
export class BallTimeBlend {
  weight = 0;
  private lastTimeMs = Number.NEGATIVE_INFINITY;

  resolve(
    interpTimeMs: number,
    presentTimeMs: number,
    distanceToLocal: number,
    forcePresent: boolean,
    dt: number,
  ): number {
    const target = forcePresent
      ? 1
      : Math.min(1, Math.max(0, (FAR_DISTANCE - distanceToLocal) / (FAR_DISTANCE - NEAR_DISTANCE)));
    const step = BLEND_RATE * dt;
    this.weight += Math.max(-step, Math.min(step, target - this.weight));
    let time = interpTimeMs + (presentTimeMs - interpTimeMs) * this.weight;
    if (time < this.lastTimeMs && this.lastTimeMs - time < RESYNC_MS) time = this.lastTimeMs;
    this.lastTimeMs = time;
    return time;
  }
}
