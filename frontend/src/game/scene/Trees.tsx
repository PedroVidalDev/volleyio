import { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';

import { toonMaterial } from '../materials/toon';

const TREE_COUNT = 46;
const MIN_DISTANCE = 30;
const DISTANCE_RANGE = 34;
const LEAF_COLORS = ['#4fbf5a', '#67d36b', '#3ea65a', '#8bd650'];

const trunkGeometry = new THREE.CylinderGeometry(0.35, 0.5, 3, 8).translate(0, 1.5, 0);
const canopyGeometry = new THREE.IcosahedronGeometry(2.2, 2);
const trunkMaterial = toonMaterial('#8a5a3b');
const canopyMaterial = toonMaterial('#ffffff');

/** Deterministic pseudo-random so every client sees the same park. */
function random(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/** Ring of round cartoon trees around the arena (two instanced draws for all of them). */
export const Trees = () => {
  const trunksRef = useRef<THREE.InstancedMesh>(null);
  const canopiesRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const trunks = trunksRef.current;
    const canopies = canopiesRef.current;
    if (!trunks || !canopies) return;
    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const rotation = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const color = new THREE.Color();
    for (let i = 0; i < TREE_COUNT; i++) {
      const angle = (i / TREE_COUNT) * Math.PI * 2 + random(i) * 0.12;
      const distance = MIN_DISTANCE + random(i + 100) * DISTANCE_RANGE;
      const size = 0.8 + random(i + 200) * 0.7;
      position.set(Math.cos(angle) * distance, 0, Math.sin(angle) * distance);
      scale.setScalar(size);
      trunks.setMatrixAt(i, matrix.compose(position, rotation, scale));
      for (let c = 0; c < 2; c++) {
        position.y = (3.6 + c * 1.6) * size;
        scale.setScalar(size * (1 - c * 0.3));
        canopies.setMatrixAt(i * 2 + c, matrix.compose(position, rotation, scale));
        canopies.setColorAt(i * 2 + c, color.set(LEAF_COLORS[(i + c) % LEAF_COLORS.length]));
      }
      position.y = 0;
    }
    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
  }, []);

  return (
    <>
      <instancedMesh
        ref={trunksRef}
        args={[trunkGeometry, trunkMaterial, TREE_COUNT]}
        castShadow
        frustumCulled={false}
      />
      <instancedMesh
        ref={canopiesRef}
        args={[canopyGeometry, canopyMaterial, TREE_COUNT * 2]}
        castShadow
        frustumCulled={false}
      />
    </>
  );
};
