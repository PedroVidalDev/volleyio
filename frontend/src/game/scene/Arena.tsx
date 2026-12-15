import { Stands } from './Stands';

const FLOOR_SIZE = 120;
/** Sits below the court/free zone layers to avoid z-fighting. */
const FLOOR_Y = -0.05;
const STAND_LENGTH = 30;
const STAND_DISTANCE = 11.5;
const END_STAND_LENGTH = 18;
const END_STAND_DISTANCE = 19;

/** Simple surroundings: floor and low-poly stands on every side. */
export const Arena = () => (
  <group>
    <mesh rotation-x={-Math.PI / 2} position-y={FLOOR_Y} receiveShadow>
      <planeGeometry args={[FLOOR_SIZE, FLOOR_SIZE]} />
      <meshStandardMaterial color="#4b5d78" roughness={0.95} />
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
  </group>
);
