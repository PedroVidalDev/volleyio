import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';

import {
  EMPTY_SEAT_CHANCE,
  SEAT_INSET,
  SEAT_SPACING,
  SHIRT_COLORS,
  SKIN_COLORS,
  TIER_COUNT,
  TIER_DEPTH,
  TIER_RISE,
} from './consts';
import { advanceCrowd, createCrowdMaterial } from './crowdMaterial';
import { bowlPath, createRandom, sectionAt } from './path';

interface Fan {
  x: number;
  y: number;
  z: number;
  scale: number;
  shirt: string;
  skin: string;
  phase: number;
  speed: number;
  u: number;
}

const CROWD_SEED = 7;
const bodyGeometry = new THREE.CapsuleGeometry(0.2, 0.24, 8, 20).translate(0, 0.32, 0);
const headGeometry = new THREE.SphereGeometry(0.2, 24, 16).translate(0, 0.8, 0);
const crowdMaterial = createCrowdMaterial();

function seatFans(): Fan[] {
  const random = createRandom(CROWD_SEED);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)];
  const fans: Fan[] = [];
  for (let tier = 0; tier < TIER_COUNT; tier++) {
    for (const seat of bowlPath(tier * TIER_DEPTH + TIER_DEPTH * SEAT_INSET, SEAT_SPACING)) {
      if (random() < EMPTY_SEAT_CHANCE) continue;
      fans.push({
        x: seat.x,
        y: (tier + 1) * TIER_RISE,
        z: seat.z,
        scale: 0.88 + random() * 0.24,
        shirt: pick(SHIRT_COLORS[sectionAt(seat.z)]),
        skin: pick(SKIN_COLORS),
        phase: random() * Math.PI * 2,
        speed: 4.5 + random() * 4,
        u: seat.u,
      });
    }
  }
  return fans;
}

/** Same seats for everyone (seeded), built once: the shader reads each fan's rhythm from aCrowd. */
const fans = seatFans();
const crowdAttribute = new THREE.InstancedBufferAttribute(
  new Float32Array(fans.flatMap((fan) => [fan.phase, fan.speed, fan.u])),
  3,
);
bodyGeometry.setAttribute('aCrowd', crowdAttribute);
headGeometry.setAttribute('aCrowd', crowdAttribute);

/** Instanced bean fans on every tier, in their team's colours, bouncing and doing the wave. */
export const Crowd = () => {
  const bodiesRef = useRef<THREE.InstancedMesh>(null);
  const headsRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const bodies = bodiesRef.current;
    const heads = headsRef.current;
    if (!bodies || !heads) return;
    const matrix = new THREE.Matrix4();
    const color = new THREE.Color();
    fans.forEach((fan, i) => {
      matrix.makeScale(fan.scale, fan.scale, fan.scale).setPosition(fan.x, fan.y, fan.z);
      bodies.setMatrixAt(i, matrix);
      heads.setMatrixAt(i, matrix);
      bodies.setColorAt(i, color.set(fan.shirt));
      heads.setColorAt(i, color.set(fan.skin));
    });
    for (const mesh of [bodies, heads]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }, []);

  useFrame(({ clock }) => advanceCrowd(clock.elapsedTime));

  return (
    <>
      <instancedMesh ref={bodiesRef} args={[bodyGeometry, crowdMaterial, fans.length]} frustumCulled={false} />
      <instancedMesh ref={headsRef} args={[headGeometry, crowdMaterial, fans.length]} frustumCulled={false} />
    </>
  );
};
