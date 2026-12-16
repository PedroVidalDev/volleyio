import { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';

import { toonMaterial } from '../materials/toon';
import { createRandom } from './stadium/path';

const HILL_COUNT = 16;
const HILL_SEED = 3;
const HILL_COLORS = ['#6cc56a', '#5db86a', '#7fcf72', '#58ad74'];
const hillGeometry = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
const hillMaterial = toonMaterial('#ffffff');

/** Smooth rolling hills far behind the stadium; the fog turns them into a soft horizon. */
export const Hills = () => {
  const ref = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const hills = ref.current;
    if (!hills) return;
    const random = createRandom(HILL_SEED);
    const matrix = new THREE.Matrix4();
    const rotation = new THREE.Quaternion();
    const position = new THREE.Vector3();
    const scale = new THREE.Vector3();
    const color = new THREE.Color();
    for (let i = 0; i < HILL_COUNT; i++) {
      const angle = (i / HILL_COUNT) * Math.PI * 2 + random() * 0.3;
      const distance = 115 + random() * 30;
      position.set(Math.cos(angle) * distance, -2, Math.sin(angle) * distance);
      rotation.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, -angle);
      scale.set(22 + random() * 18, 10 + random() * 12, 34 + random() * 22);
      hills.setMatrixAt(i, matrix.compose(position, rotation, scale));
      hills.setColorAt(i, color.set(HILL_COLORS[i % HILL_COLORS.length]));
    }
    hills.instanceMatrix.needsUpdate = true;
    if (hills.instanceColor) hills.instanceColor.needsUpdate = true;
  }, []);

  return <instancedMesh ref={ref} args={[hillGeometry, hillMaterial, HILL_COUNT]} frustumCulled={false} />;
};
