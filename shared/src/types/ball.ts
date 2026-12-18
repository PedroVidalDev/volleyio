export const BallMode = {
  Held: 0, // in the server's hand before the toss
  Flight: 1, // free physics
  Dead: 2, // rally over, resting where it landed
} as const;
export type BallMode = (typeof BallMode)[keyof typeof BallMode];

export interface BallSim {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  mode: BallMode;
  /** Time scale: every touch of a rally speeds the ball up a little (same path, just faster). */
  pace: number;
  /** 0..1: how hard the last attack hit it (spike or jump serve power); 0 after a soft touch. */
  force: number;
}

/** Event flags returned by stepBall. */
export const BallEvent = {
  NetHit: 1,
  CrossedNet: 2,
  CrossedOutside: 4, // crossed the net plane outside the antennas
  Ground: 8,
} as const;

/** Sampled future ball path used by the landing indicator and the bots. */
export interface TrajectoryPrediction {
  count: number;
  xs: Float32Array;
  ys: Float32Array;
  zs: Float32Array;
  landed: boolean;
  landX: number;
  landZ: number;
}
