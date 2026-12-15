const SHADOW_EXTENT = 16;

/** Bright midday sun: a warm key light for the toon bands plus a soft sky/grass fill. */
export const Lighting = () => (
  <>
    <hemisphereLight args={['#ffffff', '#8fd18a', 1.15]} />
    <directionalLight
      position={[7, 18, 5]}
      intensity={2.1}
      color="#fff3df"
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-bias={-0.0004}
      shadow-normalBias={0.02}
      shadow-camera-left={-SHADOW_EXTENT}
      shadow-camera-right={SHADOW_EXTENT}
      shadow-camera-top={SHADOW_EXTENT}
      shadow-camera-bottom={-SHADOW_EXTENT}
      shadow-camera-near={1}
      shadow-camera-far={50}
    />
  </>
);
