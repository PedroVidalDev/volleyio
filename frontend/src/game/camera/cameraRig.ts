import { clamp } from '@/utils/math';

/** Third-person rig: behind and slightly above the player, looking along (yaw, pitch). */
const PIVOT_HEIGHT = 1.55;
const PIVOT_JUMP_FOLLOW = 0.45;
const CAMERA_DISTANCE = 5.4;
const CAMERA_LIFT = 1.0;
const MIN_CAMERA_HEIGHT = 0.4;
const MAX_AIM_DISTANCE = 30;
const AIM_LIMIT = 40;

export interface CameraPose {
  x: number;
  y: number;
  z: number;
  dirX: number;
  dirY: number;
  dirZ: number;
}

export function createCameraPose(): CameraPose {
  return { x: 0, y: 0, z: 0, dirX: 0, dirY: 0, dirZ: 1 };
}

export function computeCameraPose(
  playerX: number,
  playerY: number,
  playerZ: number,
  yaw: number,
  pitch: number,
  out: CameraPose,
): CameraPose {
  const cosPitch = Math.cos(pitch);
  out.dirX = Math.sin(yaw) * cosPitch;
  out.dirY = Math.sin(pitch);
  out.dirZ = Math.cos(yaw) * cosPitch;
  const pivotY = PIVOT_HEIGHT + playerY * PIVOT_JUMP_FOLLOW;
  out.x = playerX - out.dirX * CAMERA_DISTANCE;
  out.y = Math.max(MIN_CAMERA_HEIGHT, pivotY - out.dirY * CAMERA_DISTANCE + CAMERA_LIFT);
  out.z = playerZ - out.dirZ * CAMERA_DISTANCE;
  return out;
}

/**
 * Where the crosshair (screen center) points on the ground: the camera ray hit on y = 0,
 * or a far point along the view direction when looking above the horizon.
 */
export function computeAimPoint(
  pose: CameraPose,
  playerX: number,
  playerZ: number,
  out: { x: number; z: number },
): void {
  let x: number;
  let z: number;
  if (pose.dirY < -0.02) {
    const t = -pose.y / pose.dirY;
    x = pose.x + pose.dirX * t;
    z = pose.z + pose.dirZ * t;
  } else {
    const horizontal = Math.hypot(pose.dirX, pose.dirZ) || 1;
    x = playerX + (pose.dirX / horizontal) * MAX_AIM_DISTANCE;
    z = playerZ + (pose.dirZ / horizontal) * MAX_AIM_DISTANCE;
  }
  const dx = x - playerX;
  const dz = z - playerZ;
  const dist = Math.hypot(dx, dz);
  if (dist > MAX_AIM_DISTANCE) {
    x = playerX + (dx / dist) * MAX_AIM_DISTANCE;
    z = playerZ + (dz / dist) * MAX_AIM_DISTANCE;
  }
  out.x = clamp(x, -AIM_LIMIT, AIM_LIMIT);
  out.z = clamp(z, -AIM_LIMIT, AIM_LIMIT);
}
