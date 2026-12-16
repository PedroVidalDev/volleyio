import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';

import { toonMaterial } from '../../materials/toon';
import { BOWL_DEPTH, CORNER_RADIUS, INNER_HALF_LENGTH, INNER_HALF_WIDTH, TOWER_HEIGHT, TOWER_OUTSET } from './consts';

const HEAD_WIDTH = 5;
const HEAD_HEIGHT = 2.6;
const LAMP_COLUMNS = 4;
const LAMP_ROWS = 2;
const LAMP_RADIUS = 0.42;

const poleGeometry = new THREE.CylinderGeometry(0.26, 0.42, TOWER_HEIGHT, 32).translate(0, TOWER_HEIGHT / 2, 0);
const headGeometry = new RoundedBoxGeometry(HEAD_WIDTH, HEAD_HEIGHT, 0.5, 4, 0.22);
const lampGeometry = new THREE.CircleGeometry(LAMP_RADIUS, 32);
const poleMaterial = toonMaterial('#e4e9f2');
const headMaterial = toonMaterial('#2a2f45');
const lampMaterial = new THREE.MeshBasicMaterial({ color: '#fff7dc', toneMapped: false });

/** Tower positions: out past the bowl's four corners, along the corner diagonals. */
const TOWERS = [-1, 1].flatMap((sx) =>
  [-1, 1].map((sz) => {
    const reach = (CORNER_RADIUS + BOWL_DEPTH + TOWER_OUTSET) * Math.SQRT1_2;
    const x = sx * (INNER_HALF_WIDTH - CORNER_RADIUS + reach);
    const z = sz * (INNER_HALF_LENGTH - CORNER_RADIUS + reach);
    // Lamp faces the centre of the court and tilts down toward it.
    const yaw = Math.atan2(-x, -z);
    const pitch = Math.atan2(TOWER_HEIGHT, Math.hypot(x, z));
    return { x, z, yaw, pitch };
  }),
);

const LAMPS = Array.from({ length: LAMP_COLUMNS * LAMP_ROWS }, (_, i) => {
  const column = i % LAMP_COLUMNS;
  const row = Math.floor(i / LAMP_COLUMNS);
  return [(column - (LAMP_COLUMNS - 1) / 2) * 1.15, (row - (LAMP_ROWS - 1) / 2) * 1.15, 0.26] as const;
});

/** Four slim floodlight towers with glowing lamp panels aimed at the court. */
export const FloodLights = () => (
  <group>
    {TOWERS.map(({ x, z, yaw, pitch }) => (
      <group key={`${x}:${z}`} position={[x, 0, z]}>
        <mesh geometry={poleGeometry} material={poleMaterial} />
        <group position-y={TOWER_HEIGHT + HEAD_HEIGHT / 2} rotation={[pitch, yaw, 0, 'YXZ']}>
          <mesh geometry={headGeometry} material={headMaterial} />
          {LAMPS.map(([lx, ly, lz]) => (
            <mesh key={`${lx}:${ly}`} geometry={lampGeometry} material={lampMaterial} position={[lx, ly, lz]} />
          ))}
        </group>
      </group>
    ))}
  </group>
);
