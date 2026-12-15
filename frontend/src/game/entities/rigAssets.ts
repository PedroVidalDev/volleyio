import { Team } from '@volleyio/shared';
import * as THREE from 'three';

/** Rig proportions (meters, feet at y = 0). */
export const RIG = {
  hipY: 0.88,
  torsoY: 0.3,
  headY: 0.77,
  shoulderX: 0.31,
  shoulderY: 0.54,
  armOffsetY: -0.31,
  hipX: 0.12,
  legOffsetY: -0.44,
  arrowY: 2.35,
} as const;

/** Geometries shared by all 8 rigs. */
export const RIG_GEOMETRY = {
  torso: new THREE.BoxGeometry(0.48, 0.58, 0.28),
  shorts: new THREE.BoxGeometry(0.5, 0.2, 0.3),
  head: new THREE.IcosahedronGeometry(0.19, 1),
  arm: new THREE.BoxGeometry(0.13, 0.62, 0.13),
  leg: new THREE.BoxGeometry(0.17, 0.88, 0.18),
  arrow: new THREE.ConeGeometry(0.16, 0.34, 4),
};

const flat = (color: string) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.75 });

/** Team-colored materials shared by all rigs (high contrast: blue vs orange). */
export const RIG_MATERIALS = {
  skin: flat('#f1c27d'),
  shirt: { [Team.A]: flat('#2f7bff'), [Team.B]: flat('#ff7a1a') } as Record<number, THREE.Material>,
  shorts: { [Team.A]: flat('#1e3a8a'), [Team.B]: flat('#7c2d12') } as Record<number, THREE.Material>,
  arrow: new THREE.MeshBasicMaterial({ color: '#ffd21f' }),
};
