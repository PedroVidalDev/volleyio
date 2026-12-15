import { FIXED_DT, MAX_PREDICTION_TICKS } from '../constants/physics.js';
import { BallEvent, BallMode, type BallSim, type TrajectoryPrediction } from '../types/ball.js';
import { copyBall, createBall, stepBall } from './ball.js';

const scratchBall = createBall();

export function createTrajectory(capacity = MAX_PREDICTION_TICKS): TrajectoryPrediction {
  return {
    count: 0,
    xs: new Float32Array(capacity),
    ys: new Float32Array(capacity),
    zs: new Float32Array(capacity),
    landed: false,
    landX: 0,
    landZ: 0,
  };
}

/**
 * Simulates the ball forward until it touches the ground (no player contacts).
 * Sample i holds the ball position (i + 1) ticks in the future. Allocation free.
 */
export function predictTrajectory(ball: BallSim, out: TrajectoryPrediction): TrajectoryPrediction {
  out.count = 0;
  out.landed = false;
  if (ball.mode !== BallMode.Flight) return out;

  copyBall(ball, scratchBall);
  const capacity = out.xs.length;
  for (let i = 0; i < capacity; i++) {
    const events = stepBall(scratchBall, FIXED_DT);
    out.xs[i] = scratchBall.x;
    out.ys[i] = scratchBall.y;
    out.zs[i] = scratchBall.z;
    out.count = i + 1;
    if (events & BallEvent.Ground) {
      out.landed = true;
      out.landX = scratchBall.x;
      out.landZ = scratchBall.z;
      break;
    }
  }
  return out;
}

/** First sample index where the ball is falling and at or below `height`, or -1. */
export function findDescendingSample(trajectory: TrajectoryPrediction, height: number, fromIndex = 0): number {
  for (let i = Math.max(1, fromIndex); i < trajectory.count; i++) {
    if (trajectory.ys[i] <= height && trajectory.ys[i] < trajectory.ys[i - 1]) return i;
  }
  return -1;
}
