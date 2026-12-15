import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type * as THREE from 'three';

import { RIG, RIG_GEOMETRY, RIG_MATERIALS } from './rigAssets';

const BOB_AMPLITUDE = 0.09;
const BOB_SPEED = 4;
const SPIN_SPEED = 2;

/** Bobbing, spinning arrow above the local player's head ("this is you"). */
export const LocalPlayerArrow = () => {
  const ref = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = clock.elapsedTime;
    mesh.position.y = RIG.arrowY + Math.sin(t * BOB_SPEED) * BOB_AMPLITUDE;
    mesh.rotation.y = t * SPIN_SPEED;
  });

  return <mesh ref={ref} geometry={RIG_GEOMETRY.arrow} material={RIG_MATERIALS.arrow} rotation-x={Math.PI} />;
};
