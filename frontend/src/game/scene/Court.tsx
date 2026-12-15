import {
  ARENA_HALF_LENGTH,
  ARENA_HALF_WIDTH,
  ATTACK_LINE_DISTANCE,
  COURT_HALF_LENGTH,
  COURT_HALF_WIDTH,
} from '@volleyio/shared';

import { toonMaterial } from '../materials/toon';

const LINE_WIDTH = 0.06;
const LINE_HEIGHT = 0.012;
const FREE_ZONE_MARGIN = 1;
/** Ground layers are a centimeter apart so they never z-fight at a distance. */
const COURT_Y = 0.01;
const LINE_Y = 0.012;

const courtMaterial = toonMaterial('#ffa94d');
const freeZoneMaterial = toonMaterial('#3cc8c0');
const lineMaterial = toonMaterial('#ffffff');

/** Court lines as thin boxes: [centerX, centerZ, sizeX, sizeZ]. */
const LINES: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, -COURT_HALF_LENGTH, COURT_HALF_WIDTH * 2 + LINE_WIDTH, LINE_WIDTH],
  [0, COURT_HALF_LENGTH, COURT_HALF_WIDTH * 2 + LINE_WIDTH, LINE_WIDTH],
  [-COURT_HALF_WIDTH, 0, LINE_WIDTH, COURT_HALF_LENGTH * 2],
  [COURT_HALF_WIDTH, 0, LINE_WIDTH, COURT_HALF_LENGTH * 2],
  [0, 0, COURT_HALF_WIDTH * 2, LINE_WIDTH],
  [0, -ATTACK_LINE_DISTANCE, COURT_HALF_WIDTH * 2, LINE_WIDTH],
  [0, ATTACK_LINE_DISTANCE, COURT_HALF_WIDTH * 2, LINE_WIDTH],
];

export const Court = () => (
  <group>
    <mesh rotation-x={-Math.PI / 2} material={freeZoneMaterial} receiveShadow>
      <planeGeometry args={[(ARENA_HALF_WIDTH + FREE_ZONE_MARGIN) * 2, (ARENA_HALF_LENGTH + FREE_ZONE_MARGIN) * 2]} />
    </mesh>
    <mesh rotation-x={-Math.PI / 2} position-y={COURT_Y} material={courtMaterial} receiveShadow>
      <planeGeometry args={[COURT_HALF_WIDTH * 2, COURT_HALF_LENGTH * 2]} />
    </mesh>
    {LINES.map(([x, z, sx, sz]) => (
      <mesh key={`${x}:${z}`} position={[x, LINE_Y + LINE_HEIGHT / 2, z]} material={lineMaterial} receiveShadow>
        <boxGeometry args={[sx, LINE_HEIGHT, sz]} />
      </mesh>
    ))}
  </group>
);
