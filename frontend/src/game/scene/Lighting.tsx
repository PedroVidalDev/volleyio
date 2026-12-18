import { SUN_DIRECTION } from './consts';

const SHADOW_EXTENT = 17;

/** Bright midday sun: a warm key light for the toon bands plus a soft sky/floor fill. */
export const Lighting = () => (
  <>
    <hemisphereLight args={['#ffffff', '#a9bddc', 1.15]} />
    <directionalLight
      position={SUN_DIRECTION}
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
