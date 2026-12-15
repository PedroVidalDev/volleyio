import { useFrame } from '@react-three/fiber';
import { BALL_RADIUS } from '@volleyio/shared';
import { useRef } from 'react';
import * as THREE from 'three';

import type { EffectsSystem } from '../effects/EffectsSystem';
import { outlineMaterial, toonMaterial } from '../materials/toon';
import type { BallPredictor } from '../prediction/BallPredictor';
import { getBallTexture } from './textures';

interface BallProps {
  ball: BallPredictor;
  effects: EffectsSystem;
}

const VISUAL_RADIUS = BALL_RADIUS * 1.25;
const SHADOW_MAX_HEIGHT = 9;
const TRAIL_LENGTH = 7;
/** Trail fades in between these speeds (m/s): only spikes and hard drives leave a streak. */
const TRAIL_MIN_SPEED = 11;
const TRAIL_FULL_SPEED = 20;
/** A render jump larger than this is a reset (new rally), never a streak. */
const TELEPORT_DISTANCE = 2;
const SQUASH_AMOUNT = 0.32;
const SPEED_SMOOTHING = 0.25;

const ballGeometry = new THREE.SphereGeometry(VISUAL_RADIUS, 28, 18);
const trailGeometry = new THREE.SphereGeometry(VISUAL_RADIUS, 12, 8);
const ballMaterial = toonMaterial('#ffffff').clone();
ballMaterial.map = getBallTexture();
const trailMaterial = new THREE.MeshBasicMaterial({
  color: '#fff7c2',
  transparent: true,
  opacity: 0.35,
  depthWrite: false,
});

const spinAxis = new THREE.Vector3();
const spinStep = new THREE.Quaternion();
const trailMatrix = new THREE.Matrix4();
const trailPosition = new THREE.Vector3();
const trailScale = new THREE.Vector3();
const identity = new THREE.Quaternion();

/**
 * Cartoon ball: cel-shaded with an outline, rolls along its motion, squashes and wobbles on every
 * touch, leaves a ghost streak when it flies fast, and keeps a blob shadow below it for depth.
 */
export const Ball = ({ ball, effects }: BallProps) => {
  const groupRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const shadowMaterialRef = useRef<THREE.MeshBasicMaterial>(null);
  const trailRef = useRef<THREE.InstancedMesh>(null);
  const stateRef = useRef({
    x: 0,
    y: 0,
    z: 0,
    speed: 0,
    history: new Float32Array(TRAIL_LENGTH * 3),
    head: 0,
    filled: 0,
  });

  useFrame((_, dt) => {
    const group = groupRef.current;
    const spin = spinRef.current;
    const shadow = shadowRef.current;
    const shadowMaterial = shadowMaterialRef.current;
    const trail = trailRef.current;
    if (!group || !spin || !shadow || !shadowMaterial || !trail) return;
    const state = stateRef.current;
    const { x, y, z } = ball.render;
    group.position.set(x, y, z);

    const dx = x - state.x;
    const dy = y - state.y;
    const dz = z - state.z;
    const moved = Math.hypot(dx, dy, dz);
    const teleported = moved > TELEPORT_DISTANCE;
    if (!teleported && dt > 0) {
      state.speed += (moved / dt - state.speed) * SPEED_SMOOTHING;
      const rolled = Math.hypot(dx, dz);
      if (rolled > 1e-4) {
        spinAxis.set(dz, 0, -dx).normalize();
        spinStep.setFromAxisAngle(spinAxis, rolled / VISUAL_RADIUS);
        spin.quaternion.premultiply(spinStep);
      }
    } else {
      state.speed = 0;
      state.filled = 0;
    }
    state.x = x;
    state.y = y;
    state.z = z;

    // Squash & wobble right after a touch (scales in world axes: the spin lives in a child group).
    const impact = effects.ballImpact;
    const wobble = SQUASH_AMOUNT * impact * Math.cos((1 - impact) * 11);
    group.scale.set(1 + wobble * 0.6, 1 - wobble, 1 + wobble * 0.6);

    state.history[state.head * 3] = x;
    state.history[state.head * 3 + 1] = y;
    state.history[state.head * 3 + 2] = z;
    state.head = (state.head + 1) % TRAIL_LENGTH;
    state.filled = Math.min(state.filled + 1, TRAIL_LENGTH);
    const strength = THREE.MathUtils.clamp(
      (state.speed - TRAIL_MIN_SPEED) / (TRAIL_FULL_SPEED - TRAIL_MIN_SPEED),
      0,
      1,
    );
    let visibleCount = 0;
    if (strength > 0) {
      for (let i = 1; i < state.filled; i++) {
        const index = ((state.head - 1 - i + TRAIL_LENGTH * 2) % TRAIL_LENGTH) * 3;
        trailPosition.set(state.history[index], state.history[index + 1], state.history[index + 2]);
        trailScale.setScalar(strength * (1 - i / TRAIL_LENGTH) * 0.95);
        trailMatrix.compose(trailPosition, identity, trailScale);
        trail.setMatrixAt(visibleCount++, trailMatrix);
      }
      trail.instanceMatrix.needsUpdate = true;
    }
    trail.count = visibleCount;

    const heightFactor = Math.min(y / SHADOW_MAX_HEIGHT, 1);
    shadow.position.set(x, 0.03, z);
    shadow.scale.setScalar(1 - heightFactor * 0.5);
    shadowMaterial.opacity = 0.5 * (1 - heightFactor * 0.7);
  });

  return (
    <>
      <group ref={groupRef}>
        <group ref={spinRef}>
          <mesh geometry={ballGeometry} material={ballMaterial} castShadow />
        </group>
        <mesh geometry={ballGeometry} material={outlineMaterial(0.022)} />
      </group>
      <instancedMesh ref={trailRef} args={[trailGeometry, trailMaterial, TRAIL_LENGTH]} frustumCulled={false} />
      <mesh ref={shadowRef} rotation-x={-Math.PI / 2} renderOrder={1}>
        <circleGeometry args={[VISUAL_RADIUS * 1.3, 20]} />
        <meshBasicMaterial ref={shadowMaterialRef} color="#2a2340" transparent depthWrite={false} />
      </mesh>
    </>
  );
};
