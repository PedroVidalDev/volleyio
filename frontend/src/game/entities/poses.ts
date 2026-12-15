import { DIVE_RECOVER_TIME, PlayerAction, SPIKE_ACTIVE_TIME } from '@volleyio/shared';

import { clamp, lerp } from '@/utils/math';

import type { RenderPlayer } from '../runtime/types';

/** Target joint angles (radians) for one frame. Arms/legs hang along -Y; rotation.x < 0 swings them forward. */
export interface PoseTargets {
  bodyTilt: number;
  bodyDrop: number;
  armLeftX: number;
  armRightX: number;
  armLeftZ: number;
  armRightZ: number;
  legLeftX: number;
  legRightX: number;
}

export function createPoseTargets(): PoseTargets {
  return { bodyTilt: 0, bodyDrop: 0, armLeftX: 0, armRightX: 0, armLeftZ: 0, armRightZ: 0, legLeftX: 0, legRightX: 0 };
}

const ARMS_UP = -3.05;
const DIVE_TILT = 1.35;
const DIVE_DROP = -0.58;

/** Computes the pose for the player's current action. `runPhase` advances with movement speed. */
export function computePose(player: RenderPlayer, runPhase: number, out: PoseTargets): void {
  const stride = clamp(player.speed / 6, 0, 1);
  const swing = Math.sin(runPhase);
  out.bodyTilt = stride * 0.12;
  out.bodyDrop = 0;
  out.armLeftX = swing * 0.6 * stride;
  out.armRightX = -swing * 0.6 * stride;
  out.armLeftZ = 0.08;
  out.armRightZ = -0.08;
  out.legLeftX = -swing * 0.75 * stride;
  out.legRightX = swing * 0.75 * stride;

  if (!player.grounded && player.action === PlayerAction.None) {
    out.armLeftX = -2.4;
    out.armRightX = -2.5;
    out.legLeftX = 0.45;
    out.legRightX = -0.15;
  }

  switch (player.action) {
    case PlayerAction.Bump:
      out.armLeftX = -0.95;
      out.armRightX = -0.95;
      out.armLeftZ = -0.28;
      out.armRightZ = 0.28;
      out.bodyTilt = 0.2;
      out.bodyDrop = -0.06;
      out.legLeftX = -0.3;
      out.legRightX = 0.3;
      break;
    case PlayerAction.Spike: {
      const t = clamp(player.actionTime / SPIKE_ACTIVE_TIME, 0, 1);
      out.armRightX = lerp(-2.95, -0.45, t);
      out.armLeftX = -2.0;
      out.bodyTilt = lerp(-0.25, 0.35, t);
      out.legLeftX = 0.4;
      out.legRightX = -0.1;
      break;
    }
    case PlayerAction.Block:
      out.armLeftX = ARMS_UP;
      out.armRightX = ARMS_UP;
      out.armLeftZ = 0.12;
      out.armRightZ = -0.12;
      out.legLeftX = 0.1;
      out.legRightX = 0.1;
      break;
    case PlayerAction.Dive:
      out.bodyTilt = DIVE_TILT;
      out.bodyDrop = DIVE_DROP;
      out.armLeftX = ARMS_UP;
      out.armRightX = ARMS_UP;
      out.legLeftX = 0.15;
      out.legRightX = 0.05;
      break;
    case PlayerAction.Recover: {
      const t = clamp(player.actionTime / DIVE_RECOVER_TIME, 0, 1);
      out.bodyTilt = DIVE_TILT * (1 - t);
      out.bodyDrop = DIVE_DROP * (1 - t);
      out.armLeftX = lerp(ARMS_UP, -0.4, t);
      out.armRightX = lerp(ARMS_UP, -0.4, t);
      break;
    }
  }

  if (player.holdingBall) {
    out.armLeftX = -0.5;
    out.armRightX = -1.25;
  }
  if (player.exhausted && player.grounded && player.action === PlayerAction.None) {
    out.bodyTilt = Math.max(out.bodyTilt, 0.3);
    out.armLeftX -= 0.25;
    out.armRightX -= 0.25;
  }
}
