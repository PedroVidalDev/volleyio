import { Canvas } from '@react-three/fiber';

import { MatchScene } from '@/game/scene/MatchScene';

import { ConnectionStatus } from './components/ConnectionStatus';
import { Hud } from './components/Hud';
import { MatchOverOverlay } from './components/MatchOverOverlay';
import { PauseMenu } from './components/PauseMenu';
import { TutorialDoneOverlay } from './components/TutorialDoneOverlay';
import { CANVAS_CAMERA, CANVAS_DPR, CANVAS_GL, CONNECTING_LABEL } from './consts';
import { useAimHotkey } from './hooks/useAimHotkey';
import { useMatchControls } from './hooks/useMatchControls';
import { useMatchSession } from './hooks/useMatchSession';
import type { MatchProps } from './types';

/**
 * Live match view (2v2, 3v3 or 4v4): "Treino com Bots", a private room started from its lobby card,
 * a quick match, or the interactive tutorial.
 */
export const Match = ({ mode }: MatchProps) => {
  const { hostRef, runtime, status, error } = useMatchSession(mode);
  const controls = useMatchControls(runtime, mode);
  useAimHotkey();

  return (
    <div ref={hostRef} className="relative h-full w-full bg-sky">
      {runtime && (
        <>
          <Canvas shadows="percentage" dpr={CANVAS_DPR} gl={CANVAS_GL} camera={CANVAS_CAMERA}>
            <MatchScene runtime={runtime} />
          </Canvas>
          <Hud runtime={runtime} mode={mode} stakes={controls.stakes} />
          {controls.matchOver ? (
            <MatchOverOverlay
              rematch={controls.rematch}
              stakes={controls.stakes}
              onPlayAgain={controls.restart}
              onExit={controls.exit}
            />
          ) : (
            controls.paused && (
              <PauseMenu
                mode={mode}
                stakes={controls.stakes}
                firstTime={controls.firstTime}
                onResume={controls.resume}
                onResetPoint={controls.resetPoint}
                onRestart={controls.restart}
                onSkipTutorialStep={controls.skipTutorialStep}
                onExit={controls.exit}
                audioSettings={controls.audioSettings}
                onAudioChange={controls.updateAudioSettings}
              />
            )
          )}
          {controls.tutorialOver && <TutorialDoneOverlay onPractice={controls.practice} onExit={controls.exit} />}
        </>
      )}
      <ConnectionStatus connectingLabel={CONNECTING_LABEL[mode]} status={status} error={error} onExit={controls.exit} />
    </div>
  );
};
