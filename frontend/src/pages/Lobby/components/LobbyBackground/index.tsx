import { Canvas } from '@react-three/fiber';

import { MatchScene } from '@/game/scene/MatchScene';

import { BACKGROUND_CAMERA, BACKGROUND_DPR, BACKGROUND_GL } from './consts';
import { useShowcaseRuntime } from './hooks/useShowcaseRuntime';

/** Live 4v4 bots match behind the lobby menus, filmed by an orbiting broadcast camera. */
export const LobbyBackground = () => {
  const { hostRef, runtime } = useShowcaseRuntime();

  return (
    <div ref={hostRef} className="absolute inset-0" aria-hidden="true">
      {runtime && (
        <Canvas shadows="percentage" dpr={BACKGROUND_DPR} gl={BACKGROUND_GL} camera={BACKGROUND_CAMERA}>
          <MatchScene runtime={runtime} showcase />
        </Canvas>
      )}
    </div>
  );
};
