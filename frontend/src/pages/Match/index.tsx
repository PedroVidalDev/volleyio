import { Canvas } from '@react-three/fiber';

import { MatchScene } from '@/game/scene/MatchScene';

import { ConnectionStatus } from './components/ConnectionStatus';
import { Hud } from './components/Hud';
import { MatchOverOverlay } from './components/MatchOverOverlay';
import { PauseMenu } from './components/PauseMenu';
import { CANVAS_CAMERA, CANVAS_DPR, CANVAS_GL } from './consts';
import { useMatchControls } from './hooks/useMatchControls';
import { useMatchSession } from './hooks/useMatchSession';

/** Live 4v4 match view (currently the "Treino com Bots" training mode). */
export const Match = () => {
  const { hostRef, runtime, status, error } = useMatchSession();
  const controls = useMatchControls(runtime);

  return (
    <div ref={hostRef} className="relative h-full w-full bg-slate-950">
      {runtime && (
        <>
          <Canvas shadows="percentage" dpr={CANVAS_DPR} gl={CANVAS_GL} camera={CANVAS_CAMERA}>
            <MatchScene runtime={runtime} />
          </Canvas>
          <Hud runtime={runtime} />
          {controls.matchOver ? (
            <MatchOverOverlay onPlayAgain={controls.restart} onExit={controls.exit} />
          ) : (
            controls.paused && (
              <PauseMenu
                firstTime={controls.firstTime}
                onResume={controls.resume}
                onResetPoint={controls.resetPoint}
                onRestart={controls.restart}
                onExit={controls.exit}
              />
            )
          )}
        </>
      )}
      <ConnectionStatus status={status} error={error} onExit={controls.exit} />
    </div>
  );
};
