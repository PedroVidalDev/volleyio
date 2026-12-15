const STAND_ROWS = 4;

/** Low-poly bleachers: stacked boxes stepping back from the court. */
export const Stands = ({ length }: { length: number }) => (
  <group>
    {Array.from({ length: STAND_ROWS }, (_, row) => (
      <mesh key={row} position={[0, 0.35 + row * 0.7, -row * 0.9]} castShadow receiveShadow>
        <boxGeometry args={[length, 0.7, 0.9]} />
        <meshStandardMaterial color={row % 2 === 0 ? '#334155' : '#3f4f68'} roughness={0.9} />
      </mesh>
    ))}
  </group>
);
