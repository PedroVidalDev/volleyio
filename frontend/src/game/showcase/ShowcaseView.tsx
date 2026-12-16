import { Canvas } from '@react-three/fiber';

import { MatchScene } from '../scene/MatchScene';
import { SHOWCASE_CAMERA, SHOWCASE_DPR, SHOWCASE_GL } from './consts';
import { useShowcaseRuntime } from './useShowcaseRuntime';

interface ShowcaseViewProps {
  /** Aims this far left of the action so the court sits right of a menu (0 = centered). */
  frameShift?: number;
  className?: string;
}

/**
 * Live bots-only match watched as a spectator, filmed by an orbiting broadcast camera
 * (lobby, private room and login backgrounds). Stays empty when the server is unreachable.
 */
export const ShowcaseView = ({ frameShift = 0, className = '' }: ShowcaseViewProps) => {
  const { hostRef, runtime } = useShowcaseRuntime();

  return (
    <div ref={hostRef} className={className} aria-hidden="true">
      {runtime && (
        <Canvas
          className="animate-fade"
          shadows="percentage"
          dpr={SHOWCASE_DPR}
          gl={SHOWCASE_GL}
          camera={SHOWCASE_CAMERA}
        >
          <MatchScene runtime={runtime} showcase frameShift={frameShift} />
        </Canvas>
      )}
    </div>
  );
};
