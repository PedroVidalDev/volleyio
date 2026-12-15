import { toonMaterial } from '../materials/toon';
import { Stands } from './Stands';
import { Trees } from './Trees';

const GRASS_SIZE = 360;
/** Sits below the court/free zone layers to avoid z-fighting. */
const FLOOR_Y = -0.05;
const STAND_LENGTH = 30;
const STAND_DISTANCE = 11.5;
const END_STAND_LENGTH = 18;
const END_STAND_DISTANCE = 19;

const grassMaterial = toonMaterial('#7ed957');

/** Sunny park surroundings: grass, colorful bleachers full of fans and round trees. */
export const Arena = () => (
  <group>
    <mesh rotation-x={-Math.PI / 2} position-y={FLOOR_Y} material={grassMaterial} receiveShadow>
      <planeGeometry args={[GRASS_SIZE, GRASS_SIZE]} />
    </mesh>
    {[-1, 1].map((sign) => (
      <group key={`side-${sign}`} position-x={sign * STAND_DISTANCE} rotation-y={sign > 0 ? -Math.PI / 2 : Math.PI / 2}>
        <Stands length={STAND_LENGTH} />
      </group>
    ))}
    {[-1, 1].map((sign) => (
      <group key={`end-${sign}`} position-z={sign * END_STAND_DISTANCE} rotation-y={sign > 0 ? Math.PI : 0}>
        <Stands length={END_STAND_LENGTH} />
      </group>
    ))}
    <Trees />
  </group>
);
