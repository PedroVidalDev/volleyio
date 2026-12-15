import { lerp, lerpAngle } from '@/utils/math';

const CAPACITY = 32;

export interface InterpolatedPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  action: number;
}

/** Ring buffer of timestamped remote snapshots, sampled with linear interpolation. */
export class SnapshotBuffer {
  private readonly times = new Float64Array(CAPACITY);
  private readonly xs = new Float32Array(CAPACITY);
  private readonly ys = new Float32Array(CAPACITY);
  private readonly zs = new Float32Array(CAPACITY);
  private readonly yaws = new Float32Array(CAPACITY);
  private readonly actions = new Uint8Array(CAPACITY);
  private head = 0;
  private count = 0;

  push(time: number, x: number, y: number, z: number, yaw: number, action: number): void {
    if (this.count > 0 && time <= this.times[this.index(this.count - 1)]) return;
    const i = (this.head + this.count) % CAPACITY;
    this.times[i] = time;
    this.xs[i] = x;
    this.ys[i] = y;
    this.zs[i] = z;
    this.yaws[i] = yaw;
    this.actions[i] = action;
    if (this.count < CAPACITY) this.count++;
    else this.head = (this.head + 1) % CAPACITY;
  }

  /** Writes the pose at `time` into `out`; holds the newest/oldest sample outside the buffered range. */
  sample(time: number, out: InterpolatedPose): boolean {
    if (this.count === 0) return false;
    const newest = this.index(this.count - 1);
    if (time >= this.times[newest]) {
      this.write(newest, newest, 0, out);
      return true;
    }
    for (let n = this.count - 2; n >= 0; n--) {
      const a = this.index(n);
      if (this.times[a] <= time) {
        const b = this.index(n + 1);
        const t = (time - this.times[a]) / (this.times[b] - this.times[a]);
        this.write(a, b, t, out);
        return true;
      }
    }
    const oldest = this.index(0);
    this.write(oldest, oldest, 0, out);
    return true;
  }

  private index(n: number): number {
    return (this.head + n) % CAPACITY;
  }

  private write(a: number, b: number, t: number, out: InterpolatedPose): void {
    out.x = lerp(this.xs[a], this.xs[b], t);
    out.y = lerp(this.ys[a], this.ys[b], t);
    out.z = lerp(this.zs[a], this.zs[b], t);
    out.yaw = lerpAngle(this.yaws[a], this.yaws[b], t);
    out.action = t < 0.5 ? this.actions[a] : this.actions[b];
  }
}
