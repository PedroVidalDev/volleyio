import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

import { toonMaterial } from '../materials/toon';

interface StandsProps {
  length: number;
}

const STAND_ROWS = 4;
const ROW_HEIGHT = 0.7;
const ROW_DEPTH = 0.9;
const SEAT_SPACING = 0.85;
const EMPTY_SEAT_CHANCE = 0.25;
const BENCH_COLORS = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff'];
const SHIRT_COLORS = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#c77dff', '#ff9f43', '#ffffff', '#3d8bff'];
const SKIN_COLORS = ['#ffd9bd', '#f3c28f', '#c98b5a', '#8d5a3b'];
const BOB_HEIGHT = 0.16;

const benchMaterials = BENCH_COLORS.map((color) => toonMaterial(color));
const bodyGeometry = new THREE.CapsuleGeometry(0.2, 0.22, 4, 10).translate(0, 0.31, 0);
const headGeometry = new THREE.SphereGeometry(0.21, 14, 10).translate(0, 0.78, 0);
const crowdMaterial = toonMaterial('#ffffff');
const matrix = new THREE.Matrix4();
const position = new THREE.Vector3();
const rotation = new THREE.Quaternion();
const scale = new THREE.Vector3(1, 1, 1);

interface Spectator {
  x: number;
  y: number;
  z: number;
  phase: number;
  speed: number;
}

function seatCrowd(length: number): Spectator[] {
  const crowd: Spectator[] = [];
  const seats = Math.floor(length / SEAT_SPACING);
  for (let row = 0; row < STAND_ROWS; row++) {
    for (let s = 0; s < seats; s++) {
      if (Math.random() < EMPTY_SEAT_CHANCE) continue;
      crowd.push({
        x: (s - (seats - 1) / 2) * SEAT_SPACING,
        y: (row + 1) * ROW_HEIGHT,
        z: -row * ROW_DEPTH,
        phase: Math.random() * Math.PI * 2,
        speed: 5 + Math.random() * 4,
      });
    }
  }
  return crowd;
}

/** Colorful bleachers full of little cheering fans (instanced bodies and heads, bobbing). */
export const Stands = ({ length }: StandsProps) => {
  const bodiesRef = useRef<THREE.InstancedMesh>(null);
  const headsRef = useRef<THREE.InstancedMesh>(null);
  const crowd = useMemo(() => seatCrowd(length), [length]);
  const benchGeometry = useMemo(() => new THREE.BoxGeometry(length, ROW_HEIGHT, ROW_DEPTH), [length]);

  useLayoutEffect(() => {
    const bodies = bodiesRef.current;
    const heads = headsRef.current;
    if (!bodies || !heads) return;
    const color = new THREE.Color();
    crowd.forEach((_, i) => {
      bodies.setColorAt(i, color.set(SHIRT_COLORS[Math.floor(Math.random() * SHIRT_COLORS.length)]));
      heads.setColorAt(i, color.set(SKIN_COLORS[Math.floor(Math.random() * SKIN_COLORS.length)]));
    });
    if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
    if (heads.instanceColor) heads.instanceColor.needsUpdate = true;
  }, [crowd]);

  useFrame(({ clock }) => {
    const bodies = bodiesRef.current;
    const heads = headsRef.current;
    if (!bodies || !heads) return;
    const t = clock.elapsedTime;
    crowd.forEach((fan, i) => {
      position.set(fan.x, fan.y + Math.max(0, Math.sin(t * fan.speed + fan.phase)) * BOB_HEIGHT, fan.z);
      matrix.compose(position, rotation, scale);
      bodies.setMatrixAt(i, matrix);
      heads.setMatrixAt(i, matrix);
    });
    bodies.instanceMatrix.needsUpdate = true;
    heads.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      {Array.from({ length: STAND_ROWS }, (_, row) => (
        <mesh
          key={row}
          position={[0, ROW_HEIGHT / 2 + row * ROW_HEIGHT, -row * ROW_DEPTH]}
          geometry={benchGeometry}
          material={benchMaterials[row % benchMaterials.length]}
          receiveShadow
        />
      ))}
      <instancedMesh ref={bodiesRef} args={[bodyGeometry, crowdMaterial, crowd.length]} frustumCulled={false} />
      <instancedMesh ref={headsRef} args={[headGeometry, crowdMaterial, crowd.length]} frustumCulled={false} />
    </group>
  );
};
