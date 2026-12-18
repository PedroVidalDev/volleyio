import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type * as THREE from 'three';

import { useHudStore } from '../runtime/hudStore';
import type { AimPoint } from '../runtime/types';

interface AimReticleProps {
  aim: AimPoint;
}

/**
 * Small ring on the floor where the crosshair points: this is where your next touch sends the ball.
 * Hidden with the crosshair (F5).
 */
export const AimReticle = ({ aim }: AimReticleProps) => {
  const ref = useRef<THREE.Mesh>(null);
  const hidden = useHudStore((state) => state.aimHidden);

  useFrame(() => {
    ref.current?.position.set(aim.x, 0.04, aim.z);
  });

  return (
    <mesh ref={ref} rotation-x={-Math.PI / 2} renderOrder={3} visible={!hidden}>
      <ringGeometry args={[0.22, 0.3, 24]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.7} depthWrite={false} />
    </mesh>
  );
};
