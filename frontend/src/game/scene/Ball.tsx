import { useFrame } from '@react-three/fiber';
import { BALL_RADIUS } from '@volleyio/shared';
import { useRef } from 'react';
import * as THREE from 'three';

import type { BallPredictor } from '../prediction/BallPredictor';
import { getBallTexture } from './textures';

interface BallProps {
  ball: BallPredictor;
}

const VISUAL_RADIUS = BALL_RADIUS * 1.15;
const SHADOW_MAX_HEIGHT = 9;
const spinAxis = new THREE.Vector3();
const spinStep = new THREE.Quaternion();

/** The ball mesh (spinning along its motion) plus a blob shadow right below it for depth reading. */
export const Ball = ({ ball }: BallProps) => {
  const ballRef = useRef<THREE.Mesh>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const shadowMaterialRef = useRef<THREE.MeshBasicMaterial>(null);
  const last = useRef({ x: 0, z: 0 });

  useFrame((_, dt) => {
    const mesh = ballRef.current;
    const shadow = shadowRef.current;
    const shadowMaterial = shadowMaterialRef.current;
    if (!mesh || !shadow || !shadowMaterial) return;
    const { x, y, z } = ball.render;
    mesh.position.set(x, y, z);

    const dx = x - last.current.x;
    const dz = z - last.current.z;
    const distance = Math.hypot(dx, dz);
    if (distance > 1e-4 && distance < 2 && dt > 0) {
      spinAxis.set(dz, 0, -dx).normalize();
      spinStep.setFromAxisAngle(spinAxis, distance / VISUAL_RADIUS);
      mesh.quaternion.premultiply(spinStep);
    }
    last.current.x = x;
    last.current.z = z;

    const heightFactor = Math.min(y / SHADOW_MAX_HEIGHT, 1);
    shadow.position.set(x, 0.03, z);
    shadow.scale.setScalar(1 - heightFactor * 0.5);
    shadowMaterial.opacity = 0.55 * (1 - heightFactor * 0.7);
  });

  return (
    <>
      <mesh ref={ballRef} castShadow>
        <sphereGeometry args={[VISUAL_RADIUS, 24, 16]} />
        <meshStandardMaterial map={getBallTexture()} roughness={0.45} emissive="#2a2200" />
      </mesh>
      <mesh ref={shadowRef} rotation-x={-Math.PI / 2} renderOrder={1}>
        <circleGeometry args={[VISUAL_RADIUS * 1.3, 20]} />
        <meshBasicMaterial ref={shadowMaterialRef} color="#000000" transparent depthWrite={false} />
      </mesh>
    </>
  );
};
