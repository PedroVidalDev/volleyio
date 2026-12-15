const SHADOW_EXTENT = 16;

export const Lighting = () => (
  <>
    <hemisphereLight args={['#e6f0ff', '#3a4256', 1.1]} />
    <directionalLight
      position={[7, 18, 5]}
      intensity={2.2}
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
