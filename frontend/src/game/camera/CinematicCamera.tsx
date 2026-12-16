import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';

import { dampFactor } from '@/utils/math';

import type { BallPredictor } from '../prediction/BallPredictor';

/** Elliptical orbit: inside the side stands (x) and short of the end stands (z), above the crowd. */
const ORBIT_RADIUS_X = 10.5;
const ORBIT_RADIUS_Z = 17.5;
const ORBIT_HEIGHT = 9.5;
const HEIGHT_SWAY = 1.4;
const ORBIT_SPEED = 0.07;
const LOOK_HEIGHT = 0.6;
/** How much the camera drifts toward the ball, and how quickly. */
const BALL_FOLLOW = 0.4;
const FOLLOW_RATE = 1.2;

interface CinematicCameraProps {
  ball: BallPredictor;
  /** Aim this far to the left of the action so the court sits right of a menu (0 = centered). */
  frameShift: number;
}

/** Slow broadcast-style orbit around the court that softly tracks the ball (background views). */
export const CinematicCamera = ({ ball, frameShift }: CinematicCameraProps) => {
  const camera = useThree((state) => state.camera);
  const target = useMemo(() => new THREE.Vector3(), []);
  const orbit = useRef({ angle: 0.9, lookX: 0, lookZ: 0 });

  useFrame((_, dt) => {
    const state = orbit.current;
    state.angle += ORBIT_SPEED * dt;
    const k = dampFactor(FOLLOW_RATE, dt);
    state.lookX += (ball.render.x * BALL_FOLLOW - state.lookX) * k;
    state.lookZ += (ball.render.z * BALL_FOLLOW - state.lookZ) * k;
    camera.position.set(
      Math.sin(state.angle) * ORBIT_RADIUS_X,
      ORBIT_HEIGHT + Math.sin(state.angle * 0.6) * HEIGHT_SWAY,
      Math.cos(state.angle) * ORBIT_RADIUS_Z,
    );
    // Camera right vector is (cos, 0, -sin) of the orbit angle: look left of the action.
    target.set(
      state.lookX - Math.cos(state.angle) * frameShift,
      LOOK_HEIGHT,
      state.lookZ + Math.sin(state.angle) * frameShift,
    );
    camera.lookAt(target);
  });

  return null;
};
