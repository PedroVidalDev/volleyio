import {
  FIXED_DT,
  copyPlayerSim,
  createPlayerSim,
  decodeSelfState,
  stepPlayer,
  type PlayerInput,
  type PlayerSim,
} from '@volleyio/shared';

import { dampFactor, lerp } from '@/utils/math';

const PENDING_CAPACITY = 256;
const TICK_MS = FIXED_DT * 1000;
/** Ack timing jumps bigger than this (pause/resume) resync instantly. */
const ACK_RESYNC_MS = 250;
const ACK_LATE_DRIFT = 0.02;
/** Corrections bigger than this are teleports (rally reset): snap instead of smoothing. */
const SNAP_DISTANCE = 2.5;
const ERROR_DECAY_RATE = 14;

/**
 * Client-side prediction for the local player: applies inputs immediately with the shared
 * deterministic `stepPlayer`, then reconciles against the authoritative server state by
 * replaying unacknowledged inputs. Position errors are hidden with a decaying visual offset.
 */
export class LocalPlayerPredictor {
  readonly sim: PlayerSim = createPlayerSim(-1);
  private readonly prev: PlayerSim = createPlayerSim(-1);
  private readonly serverSim: PlayerSim = createPlayerSim(-1);
  private readonly pool: PlayerInput[] = Array.from({ length: PENDING_CAPACITY }, () => ({
    seq: 0,
    mx: 0,
    mz: 0,
    ax: 0,
    az: 0,
    buttons: 0,
  }));
  private pendingStart = 0;
  private pendingCount = 0;
  private seq = 0;
  private errorX = 0;
  private errorY = 0;
  private errorZ = 0;
  private seqOffsetMs = 0;
  private seqSynced = false;
  ready = false;

  /** Returns a pooled input object with the next sequence number (valid until 256 ticks later). */
  nextInput(): PlayerInput {
    if (this.pendingCount === PENDING_CAPACITY) {
      this.pendingStart = (this.pendingStart + 1) % PENDING_CAPACITY;
      this.pendingCount--;
    }
    const input = this.pool[(this.pendingStart + this.pendingCount) % PENDING_CAPACITY];
    input.seq = ++this.seq;
    return input;
  }

  /** Predicts one fixed tick with an input obtained from nextInput(). Returns PlayerEvent flags. */
  apply(input: PlayerInput): number {
    this.pendingCount++;
    copyPlayerSim(this.sim, this.prev);
    return stepPlayer(this.sim, input, FIXED_DT);
  }

  /** Server time (ms, tick timeline) at which the server processes input `seq`. */
  timeOfSeq(seq: number): number {
    return this.seqOffsetMs + seq * TICK_MS;
  }

  /** Server time matching the rendered local player (between the last two predicted inputs). */
  presentTimeMs(alpha: number): number {
    return this.timeOfSeq(this.seq - 1 + alpha);
  }

  get timingReady(): boolean {
    return this.seqSynced;
  }

  reconcile(data: unknown, alpha: number, serverNowMs: number): void {
    const ack = decodeSelfState(data, this.serverSim);
    if (ack < 0) return;
    this.observeAck(ack, serverNowMs);
    while (this.pendingCount > 0 && this.pool[this.pendingStart].seq <= ack) {
      this.pendingStart = (this.pendingStart + 1) % PENDING_CAPACITY;
      this.pendingCount--;
    }

    const beforeX = lerp(this.prev.x, this.sim.x, alpha);
    const beforeY = lerp(this.prev.y, this.sim.y, alpha);
    const beforeZ = lerp(this.prev.z, this.sim.z, alpha);

    copyPlayerSim(this.serverSim, this.sim);
    copyPlayerSim(this.sim, this.prev);
    for (let n = 0; n < this.pendingCount; n++) {
      copyPlayerSim(this.sim, this.prev);
      stepPlayer(this.sim, this.pool[(this.pendingStart + n) % PENDING_CAPACITY], FIXED_DT);
    }

    if (!this.ready) {
      this.ready = true;
      return;
    }
    const dx = beforeX - lerp(this.prev.x, this.sim.x, alpha);
    const dy = beforeY - lerp(this.prev.y, this.sim.y, alpha);
    const dz = beforeZ - lerp(this.prev.z, this.sim.z, alpha);
    this.errorX += dx;
    this.errorY += dy;
    this.errorZ += dz;
    if (Math.hypot(this.errorX, this.errorY, this.errorZ) > SNAP_DISTANCE) {
      this.errorX = 0;
      this.errorY = 0;
      this.errorZ = 0;
    }
  }

  /** Tracks the fastest observed ack timing: input N is processed at about offset + N ticks. */
  private observeAck(ack: number, serverNowMs: number): void {
    if (ack <= 0) return;
    const sample = serverNowMs - ack * TICK_MS;
    if (!this.seqSynced || Math.abs(sample - this.seqOffsetMs) > ACK_RESYNC_MS) {
      this.seqOffsetMs = sample;
      this.seqSynced = true;
    } else if (sample < this.seqOffsetMs) {
      this.seqOffsetMs = sample;
    } else {
      this.seqOffsetMs += (sample - this.seqOffsetMs) * ACK_LATE_DRIFT;
    }
  }

  /** Smoothed render position between the last two predicted ticks plus the decaying correction. */
  renderPosition(alpha: number, dt: number, out: { x: number; y: number; z: number }): void {
    const decay = 1 - dampFactor(ERROR_DECAY_RATE, dt);
    this.errorX *= decay;
    this.errorY *= decay;
    this.errorZ *= decay;
    out.x = lerp(this.prev.x, this.sim.x, alpha) + this.errorX;
    out.y = Math.max(0, lerp(this.prev.y, this.sim.y, alpha) + this.errorY);
    out.z = lerp(this.prev.z, this.sim.z, alpha) + this.errorZ;
  }
}
