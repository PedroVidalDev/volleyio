import * as THREE from 'three';

import { CORNER_RADIUS, INNER_HALF_LENGTH, INNER_HALF_WIDTH, NEUTRAL_SECTION_HALF_LENGTH, PATH_STEP } from './consts';

export interface PathPoint {
  x: number;
  z: number;
  /** Outward normal on the ground plane. */
  nx: number;
  nz: number;
  /** Position along the loop, 0..1. */
  u: number;
}

/**
 * Points around the bowl outline pushed `offset` metres outward (a rounded rectangle centred
 * on the court), about `step` metres apart, going round once.
 */
export function bowlPath(offset: number, step = PATH_STEP): PathPoint[] {
  const radius = CORNER_RADIUS + offset;
  const straightX = INNER_HALF_WIDTH - CORNER_RADIUS;
  const straightZ = INNER_HALF_LENGTH - CORNER_RADIUS;
  const halfWidth = straightX + radius;
  const halfLength = straightZ + radius;
  const points: Omit<PathPoint, 'u'>[] = [];

  const straight = (x0: number, z0: number, x1: number, z1: number, nx: number, nz: number) => {
    const count = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / step));
    for (let i = 0; i < count; i++) {
      const t = i / count;
      points.push({ x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, nx, nz });
    }
  };
  const arc = (cx: number, cz: number, from: number) => {
    const count = Math.max(4, Math.ceil(((Math.PI / 2) * radius) / step));
    for (let i = 0; i < count; i++) {
      const angle = from + (i / count) * (Math.PI / 2);
      const nx = Math.cos(angle);
      const nz = Math.sin(angle);
      points.push({ x: cx + nx * radius, z: cz + nz * radius, nx, nz });
    }
  };

  straight(halfWidth, -straightZ, halfWidth, straightZ, 1, 0);
  arc(straightX, straightZ, 0);
  straight(straightX, halfLength, -straightX, halfLength, 0, 1);
  arc(-straightX, straightZ, Math.PI / 2);
  straight(-halfWidth, straightZ, -halfWidth, -straightZ, -1, 0);
  arc(-straightX, -straightZ, Math.PI);
  straight(-straightX, -halfLength, straightX, -halfLength, 0, -1);
  arc(straightX, -straightZ, (3 * Math.PI) / 2);

  return points.map((point, i) => ({ ...point, u: i / points.length }));
}

/** Flat ring between two offsets, as a shape for ExtrudeGeometry (shape y = -world z). */
export function ringShape(innerOffset: number, outerOffset: number): THREE.Shape {
  const toVector = (point: PathPoint) => new THREE.Vector2(point.x, -point.z);
  const shape = new THREE.Shape(bowlPath(outerOffset).map(toVector));
  // A hole must wind opposite to its outline, or ExtrudeGeometry turns the inner walls inside out.
  shape.holes.push(new THREE.Path(bowlPath(innerOffset).map(toVector).reverse()));
  return shape;
}

/** Deterministic pseudo-random numbers, so every player sees the same crowd. */
export function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export type StandSection = 'teamA' | 'teamB' | 'neutral';

/** Fans sit behind their team; the middle of each long side (at the net line) is neutral. */
export function sectionAt(z: number): StandSection {
  if (Math.abs(z) <= NEUTRAL_SECTION_HALF_LENGTH) return 'neutral';
  return z < 0 ? 'teamA' : 'teamB';
}
