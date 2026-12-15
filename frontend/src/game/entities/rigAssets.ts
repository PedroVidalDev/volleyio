import { Team } from '@volleyio/shared';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import { paintGeometry, toonMaterial } from '../materials/toon';

/** Rig proportions (meters, feet at y = 0): a cute ~3-heads-tall toy kid about 2 m tall. */
export const RIG = {
  hipY: 0.72,
  hipX: 0.12,
  torsoY: 0.02,
  shoulderX: 0.3,
  shoulderY: 0.47,
  elbowY: -0.33,
  kneeY: -0.34,
  /** Hip-to-sole length, used by the knee IK that keeps the feet planted when the hips drop. */
  legLength: 0.73,
  neckY: 0.58,
  headCenterY: 0.33,
  eyeY: 0.366,
  arrowY: 2.32,
} as const;

const HEAD_RADIUS = 0.31;
/** Head, hair, face and eyes are modeled at HEAD_RADIUS and blown up for the big chibi head. */
const HEAD_SCALE = 1.2;
const SKIN_TONES = ['#ffd9bd', '#f3c28f', '#c98b5a', '#8d5a3b'];
const HAIR_COLORS = ['#4a2a17', '#1f1b24', '#f6cf4a', '#e0662b', '#7b4fd6', '#8a4b2a'];
const HAIR_STYLE_COUNT = 4;

function ellipsoid(radius: number, sx: number, sy: number, sz: number, segments = 18): THREE.BufferGeometry {
  return new THREE.SphereGeometry(radius, segments, Math.round(segments * 0.75)).scale(sx, sy, sz).toNonIndexed();
}

function capsule(radius: number, length: number, centerY: number): THREE.BufferGeometry {
  return new THREE.CapsuleGeometry(radius, length, 5, 14).translate(0, centerY, 0).toNonIndexed();
}

function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(parts.map((part) => (part.index ? part.toNonIndexed() : part)));
  if (!merged) throw new Error('Rig geometry merge failed');
  return merged;
}

function buildHead(): THREE.BufferGeometry {
  const ear = (side: number) => ellipsoid(0.07, 0.6, 1, 0.8, 10).translate(side * HEAD_RADIUS * 0.97, 0, 0);
  const head = new THREE.SphereGeometry(HEAD_RADIUS, 26, 20).toNonIndexed();
  return merge([head, ear(1), ear(-1)])
    .scale(HEAD_SCALE, HEAD_SCALE, HEAD_SCALE)
    .translate(0, RIG.headCenterY, 0);
}

/** Both eyes + shine, centered on the eye line so the mesh can squash vertically to blink. */
function buildEyes(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    parts.push(paintGeometry(ellipsoid(0.058, 0.8, 1.3, 0.45, 14).translate(side * 0.11, 0, 0.278), '#1d1626'));
    parts.push(paintGeometry(ellipsoid(0.021, 1, 1, 0.6, 8).translate(side * 0.11 - 0.018, 0.032, 0.302), '#ffffff'));
  }
  return merge(parts).scale(HEAD_SCALE, HEAD_SCALE, HEAD_SCALE);
}

function buildFace(): THREE.BufferGeometry {
  const cheek = (side: number) =>
    paintGeometry(ellipsoid(0.046, 1.3, 0.7, 0.3, 10).translate(side * 0.175, -0.07, 0.247), '#ff8fa3');
  const mouth = paintGeometry(
    new THREE.TorusGeometry(0.036, 0.011, 6, 14, Math.PI).rotateZ(Math.PI).translate(0, -0.085, 0.29).toNonIndexed(),
    '#6b2a3a',
  );
  return merge([cheek(-1), cheek(1), mouth])
    .scale(HEAD_SCALE, HEAD_SCALE, HEAD_SCALE)
    .translate(0, RIG.headCenterY, 0);
}

function buildHair(style: number): THREE.BufferGeometry {
  const cap = new THREE.SphereGeometry(HEAD_RADIUS * 1.07, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.52)
    .rotateX(-0.32)
    .toNonIndexed();
  const parts = [cap];
  if (style === 0) {
    // Spiky tufts.
    for (const [x, tilt] of [
      [0, 0],
      [-0.12, 0.35],
      [0.12, -0.35],
    ]) {
      parts.push(
        new THREE.ConeGeometry(0.075, 0.19, 7).rotateZ(tilt).rotateX(-0.25).translate(x, 0.34, -0.03).toNonIndexed(),
      );
    }
  } else if (style === 1) {
    // Ponytail.
    parts.push(ellipsoid(0.12, 1, 1.1, 1, 12).translate(0, 0.1, -0.34));
    parts.push(ellipsoid(0.08, 1, 1.3, 1, 10).translate(0, -0.06, -0.4));
  } else if (style === 2) {
    // Pigtail buns.
    for (const side of [-1, 1]) parts.push(ellipsoid(0.105, 1, 1, 1, 12).translate(side * 0.3, 0.1, -0.08));
  } else {
    // Bowl cut with a fringe.
    parts.push(ellipsoid(0.22, 1.35, 0.42, 0.7, 14).translate(0, 0.2, 0.2));
  }
  return merge(parts).scale(HEAD_SCALE, HEAD_SCALE, HEAD_SCALE).translate(0, RIG.headCenterY, 0);
}

/** Shin with the sock and shoe baked in, hanging from the knee (per skin tone). */
function buildShin(skin: string): THREE.BufferGeometry {
  const shin = paintGeometry(capsule(0.08, 0.14, -0.12), skin);
  const sock = paintGeometry(
    new THREE.CylinderGeometry(0.088, 0.088, 0.12, 14).translate(0, -0.2, 0).toNonIndexed(),
    '#ffffff',
  );
  const shoe = paintGeometry(ellipsoid(0.1, 1.05, 0.7, 1.55, 14).translate(0, -0.31, 0.05), '#f4f1ea');
  const sole = paintGeometry(ellipsoid(0.1, 1.08, 0.28, 1.6, 14).translate(0, -0.365, 0.05), '#e85d75');
  return merge([shin, sock, shoe, sole]);
}

/** Round chest badge bent onto the torso ellipsoid so it never floats off the shirt. */
function buildEmblem(): THREE.BufferGeometry {
  const geometry = new THREE.CircleGeometry(0.085, 20).translate(0, 0.32, 0);
  const position = geometry.getAttribute('position');
  const rx = 0.27;
  const ry = 0.27 * 1.15;
  const rz = 0.27 * 0.82;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i) - 0.3;
    const inside = Math.max(0, 1 - (x / rx) ** 2 - (y / ry) ** 2);
    position.setZ(i, rz * Math.sqrt(inside) + 0.005);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function buildForearm(): THREE.BufferGeometry {
  return merge([capsule(0.06, 0.2, -0.15), ellipsoid(0.08, 1, 1, 1, 12).translate(0, -0.33, 0.01)]);
}

/** Geometries shared by every rig (shins are per skin tone because socks/shoes are baked in). */
export const RIG_GEOMETRY = {
  shorts: ellipsoid(0.25, 1.05, 0.62, 0.85),
  torso: ellipsoid(0.27, 1, 1.15, 0.82, 20).translate(0, 0.3, 0),
  emblem: buildEmblem(),
  head: buildHead(),
  eyes: buildEyes(),
  face: buildFace(),
  hair: Array.from({ length: HAIR_STYLE_COUNT }, (_, style) => buildHair(style)),
  upperArm: capsule(0.068, 0.22, -0.17),
  forearm: buildForearm(),
  thigh: capsule(0.088, 0.2, -0.17),
  shins: SKIN_TONES.map(buildShin),
  arrow: new THREE.ConeGeometry(0.13, 0.27, 12).rotateX(Math.PI),
};

const faceMaterial = new THREE.MeshBasicMaterial({ vertexColors: true });

/** Shared, cached cel-shaded materials (blue vs orange teams stay high contrast). */
export const RIG_MATERIALS = {
  shirt: { [Team.A]: toonMaterial('#3d8bff'), [Team.B]: toonMaterial('#ff8a3d') } as Record<number, THREE.Material>,
  shorts: { [Team.A]: toonMaterial('#2350c8'), [Team.B]: toonMaterial('#d0451b') } as Record<number, THREE.Material>,
  emblem: toonMaterial('#ffffff'),
  skin: SKIN_TONES.map((tone) => toonMaterial(tone)),
  hair: HAIR_COLORS.map((color) => toonMaterial(color)),
  shins: toonMaterial('#ffffff', true),
  face: faceMaterial,
  arrow: toonMaterial('#ffd21f'),
};

interface Appearance {
  skin: number;
  hairColor: number;
  hairStyle: number;
}

/** Deterministic look per player id (FNV-1a hash), so everyone sees the same kid for the same player. */
export function appearanceFor(id: string): Appearance {
  let hash = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return {
    skin: hash % SKIN_TONES.length,
    hairColor: (hash >>> 8) % HAIR_COLORS.length,
    hairStyle: (hash >>> 16) % HAIR_STYLE_COUNT,
  };
}
