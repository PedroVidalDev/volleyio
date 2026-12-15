import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

import { dampFactor } from '@/utils/math';

import { outlineMaterial } from '../materials/toon';
import { RIG, RIG_GEOMETRY, RIG_MATERIALS } from './rigAssets';

const BOB_AMPLITUDE = 0.06;
const BOB_SPEED = 4;
const SPIN_SPEED = 2;
/** Screen-space radius (NDC, aspect corrected) around the crosshair where the arrow turns see-through. */
const CROSSHAIR_CLEARANCE = 0.22;
const FADED_OPACITY = 0.18;
const FADE_RATE = 12;

const arrowMaterial = RIG_MATERIALS.arrow.clone();
arrowMaterial.transparent = true;
const arrowOutline = outlineMaterial().clone();
arrowOutline.transparent = true;
const projected = new THREE.Vector3();

/**
 * Bobbing, spinning arrow above the local player's head ("this is you"). The third-person camera
 * looks right over the head, so the arrow fades out whenever it would cover the crosshair.
 */
export const LocalPlayerArrow = () => {
  const ref = useRef<THREE.Group>(null);

  useFrame(({ clock, camera, size }, dt) => {
    const group = ref.current;
    if (!group) return;
    const t = clock.elapsedTime;
    group.position.y = RIG.arrowY + Math.sin(t * BOB_SPEED) * BOB_AMPLITUDE;
    group.rotation.y = t * SPIN_SPEED;

    projected.setFromMatrixPosition(group.matrixWorld).project(camera);
    const aspect = size.width / Math.max(size.height, 1);
    const nearCrosshair = Math.hypot(projected.x * aspect, projected.y) < CROSSHAIR_CLEARANCE;
    const target = nearCrosshair ? FADED_OPACITY : 1;
    const opacity = arrowMaterial.opacity + (target - arrowMaterial.opacity) * dampFactor(FADE_RATE, dt);
    arrowMaterial.opacity = opacity;
    arrowOutline.uniforms.opacity.value = opacity;
  });

  return (
    <group ref={ref}>
      <mesh geometry={RIG_GEOMETRY.arrow} material={arrowMaterial} renderOrder={4} />
      <mesh geometry={RIG_GEOMETRY.arrow} material={arrowOutline} renderOrder={4} />
    </group>
  );
};
