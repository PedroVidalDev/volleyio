import * as THREE from 'three';

import { toonMaterial } from '../materials/toon';
import { Hills } from './Hills';
import { Bowl } from './stadium/Bowl';
import { BOARD_INSET, FLOOR_COLOR, GROUND_COLOR } from './stadium/consts';
import { Crowd } from './stadium/Crowd';
import { FloodLights } from './stadium/FloodLights';
import { LedBoards } from './stadium/LedBoards';
import { bowlPath } from './stadium/path';

const GROUND_SIZE = 360;
/** Below the court/free zone layers to avoid z-fighting. */
const FLOOR_Y = -0.03;
const GROUND_Y = -0.06;

const groundMaterial = toonMaterial(GROUND_COLOR);
const floorMaterial = toonMaterial(FLOOR_COLOR);
/** The arena floor fills the bowl up to the LED boards. */
const floorGeometry = new THREE.ShapeGeometry(
  new THREE.Shape(bowlPath(-BOARD_INSET).map((point) => new THREE.Vector2(point.x, -point.z))),
).rotateX(-Math.PI / 2);

/** Open-air stadium: arena floor, tiered bowl full of fans, LED boards, floodlights and far hills. */
export const Arena = () => (
  <group>
    <mesh rotation-x={-Math.PI / 2} position-y={GROUND_Y} material={groundMaterial}>
      <planeGeometry args={[GROUND_SIZE, GROUND_SIZE]} />
    </mesh>
    <mesh geometry={floorGeometry} material={floorMaterial} position-y={FLOOR_Y} receiveShadow />
    <Bowl />
    <Crowd />
    <LedBoards />
    <FloodLights />
    <Hills />
  </group>
);
