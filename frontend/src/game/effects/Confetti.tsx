import { useFrame } from '@react-three/fiber';
import { COURT_HALF_LENGTH, COURT_HALF_WIDTH, Team, teamSide } from '@volleyio/shared';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

import type { Celebration } from '../runtime/types';

interface ConfettiProps {
  celebration: Celebration;
}

const PIECE_COUNT = 140;
/** Pieces start this high above the scoring team's half and fall at a fluttering pace. */
const DROP_HEIGHT_MIN = 4.5;
const DROP_HEIGHT_RANGE = 3;
const FALL_SPEED_MIN = 2.4;
const FALL_SPEED_RANGE = 1.4;
const FLUTTER = 1.1;
/** Pieces landing on the floor shrink away over this many seconds. */
const SETTLE_TIME = 0.6;
/** Team colors first (most pieces), then white and gold sparkle. */
const PALETTES: Record<number, string[]> = {
  [Team.A]: ['#3d8bff', '#7fb4ff', '#3d8bff', '#ffffff', '#ffd21f'],
  [Team.B]: ['#ff8a3d', '#ffb37f', '#ff8a3d', '#ffffff', '#ffd21f'],
};

const pieceGeometry = new THREE.PlaneGeometry(0.14, 0.08);
const pieceMaterial = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false });
const matrix = new THREE.Matrix4();
const position = new THREE.Vector3();
const scale = new THREE.Vector3();
const rotation = new THREE.Quaternion();
const euler = new THREE.Euler();
const color = new THREE.Color();

/** Per-piece launch data, rerolled for every point. */
interface Pieces {
  x: Float32Array;
  z: Float32Array;
  height: Float32Array;
  fallSpeed: Float32Array;
  phase: Float32Array;
  spin: Float32Array;
}

function createPieces(): Pieces {
  return {
    x: new Float32Array(PIECE_COUNT),
    z: new Float32Array(PIECE_COUNT),
    height: new Float32Array(PIECE_COUNT),
    fallSpeed: new Float32Array(PIECE_COUNT),
    phase: new Float32Array(PIECE_COUNT),
    spin: new Float32Array(PIECE_COUNT),
  };
}

/** Rerolls every piece over the scoring team's half, colored from its palette. */
function launchShower(pieces: Pieces, mesh: THREE.InstancedMesh, team: number): void {
  const side = teamSide(team as Team);
  const palette = PALETTES[team] ?? PALETTES[Team.A];
  for (let i = 0; i < PIECE_COUNT; i++) {
    pieces.x[i] = (Math.random() * 2 - 1) * (COURT_HALF_WIDTH + 0.5);
    pieces.z[i] = side * (0.6 + Math.random() * COURT_HALF_LENGTH);
    pieces.height[i] = DROP_HEIGHT_MIN + Math.random() * DROP_HEIGHT_RANGE;
    pieces.fallSpeed[i] = FALL_SPEED_MIN + Math.random() * FALL_SPEED_RANGE;
    pieces.phase[i] = Math.random() * Math.PI * 2;
    pieces.spin[i] = 3 + Math.random() * 5;
    mesh.setColorAt(i, color.set(palette[i % palette.length]));
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}

/** Places every piece `age` seconds into the shower; returns how many are still visible. */
function placePieces(pieces: Pieces, mesh: THREE.InstancedMesh, age: number): number {
  let visible = 0;
  for (let i = 0; i < PIECE_COUNT; i++) {
    const drop = pieces.fallSpeed[i] * age;
    const landedFor = (drop - pieces.height[i]) / pieces.fallSpeed[i];
    const size = landedFor > 0 ? Math.max(0, 1 - landedFor / SETTLE_TIME) : 1;
    if (size > 0) visible++;
    const phase = pieces.phase[i] + age * 4;
    position.set(
      pieces.x[i] + Math.sin(phase) * FLUTTER * 0.4,
      Math.max(0.02, pieces.height[i] - drop),
      pieces.z[i] + Math.cos(phase * 0.7) * FLUTTER * 0.25,
    );
    euler.set(phase * 1.3, pieces.spin[i] * age, phase * 0.6);
    rotation.setFromEuler(euler);
    scale.setScalar(size);
    matrix.compose(position, rotation, scale);
    mesh.setMatrixAt(i, matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return visible;
}

/**
 * Confetti shower over the half of the team that scored. One instanced mesh, hidden (no draw
 * call) between points; launch data is rerolled in place, so a point allocates nothing.
 */
export const Confetti = ({ celebration }: ConfettiProps) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const pieces = useMemo(() => createPieces(), []);
  const state = useRef({ serial: celebration.serial, age: 0, active: false });

  // Instance colors exist before the first render, so the shader never recompiles on a point.
  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    for (let i = 0; i < PIECE_COUNT; i++) {
      mesh.setColorAt(i, color.set('#ffffff'));
      mesh.setMatrixAt(i, matrix.makeScale(0, 0, 0));
    }
  }, []);

  useFrame((_, dt) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const shower = state.current;

    if (celebration.serial !== shower.serial && celebration.team >= 0 && celebration.time >= 0) {
      shower.serial = celebration.serial;
      shower.age = 0;
      shower.active = true;
      launchShower(pieces, mesh, celebration.team);
    }

    mesh.visible = shower.active;
    if (!shower.active) return;
    shower.age += dt;
    if (placePieces(pieces, mesh, shower.age) === 0) shower.active = false;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[pieceGeometry, pieceMaterial, PIECE_COUNT]}
      frustumCulled={false}
      visible={false}
    />
  );
};
