import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import { toonMaterial } from '../../materials/toon';
import {
  BOWL_DEPTH,
  BOWL_HEIGHT,
  LIGHT_STRIP_COLOR,
  LIGHT_STRIP_HEIGHT,
  SECTION_COLORS,
  TIER_BEVEL,
  TIER_COUNT,
  TIER_DEPTH,
  TIER_RISE,
  WALL_COLOR,
  WALL_EXTRA_HEIGHT,
  WALL_THICKNESS,
} from './consts';
import { ringShape, sectionAt } from './path';

/** Treads face up; risers face the court. */
const TREAD_NORMAL_Y = 0.6;

/** Ring between two offsets, extruded up to `top` with softly rounded edges (smooth normals). */
function ringGeometry(innerOffset: number, outerOffset: number, top: number, bevel: number): THREE.BufferGeometry {
  const extruded = new THREE.ExtrudeGeometry(ringShape(innerOffset, outerOffset), {
    depth: top - bevel,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 3,
  });
  extruded.rotateX(-Math.PI / 2);
  extruded.deleteAttribute('normal');
  extruded.deleteAttribute('uv');
  // Shared vertices + recomputed normals: the bevels and the curves shade smoothly, no facets.
  const smooth = mergeVertices(extruded, 1e-4);
  smooth.computeVertexNormals();
  extruded.dispose();
  return smooth;
}

function paint(geometry: THREE.BufferGeometry, colorAt: (x: number, z: number, normalY: number) => THREE.Color) {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    colorAt(position.getX(i), position.getZ(i), normal.getY(i)).toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

function buildBowl(): THREE.BufferGeometry {
  const color = new THREE.Color();
  const parts: THREE.BufferGeometry[] = [];
  for (let tier = 0; tier < TIER_COUNT; tier++) {
    const ring = ringGeometry(tier * TIER_DEPTH, (tier + 1) * TIER_DEPTH, (tier + 1) * TIER_RISE, TIER_BEVEL);
    const shades = (section: keyof typeof SECTION_COLORS) => SECTION_COLORS[section][tier % 2];
    parts.push(paint(ring, (_x, z, normalY) => color.set(shades(sectionAt(z))[normalY > TREAD_NORMAL_Y ? 1 : 0])));
  }
  const wall = ringGeometry(BOWL_DEPTH, BOWL_DEPTH + WALL_THICKNESS, BOWL_HEIGHT + WALL_EXTRA_HEIGHT, TIER_BEVEL);
  parts.push(paint(wall, () => color.set(WALL_COLOR)));
  const merged = mergeGeometries(parts) as THREE.BufferGeometry;
  for (const part of parts) part.dispose();
  return merged;
}

const bowlGeometry = buildBowl();
const bowlMaterial = toonMaterial('#ffffff', true);
const stripGeometry = new THREE.ExtrudeGeometry(ringShape(BOWL_DEPTH + 0.05, BOWL_DEPTH + WALL_THICKNESS - 0.05), {
  depth: LIGHT_STRIP_HEIGHT,
  bevelEnabled: false,
}).rotateX(-Math.PI / 2);
const stripMaterial = new THREE.MeshBasicMaterial({ color: LIGHT_STRIP_COLOR, toneMapped: false });

/** Smooth tiered bowl in team colours, closed by a dark wall with a glowing light strip on top. */
export const Bowl = () => (
  <group>
    <mesh geometry={bowlGeometry} material={bowlMaterial} />
    <mesh geometry={stripGeometry} material={stripMaterial} position-y={BOWL_HEIGHT + WALL_EXTRA_HEIGHT} />
  </group>
);
