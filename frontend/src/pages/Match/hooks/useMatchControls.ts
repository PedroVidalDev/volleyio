import { MatchPhase } from '@volleyio/shared';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import { useHudStore } from '@/game/runtime/hudStore';
import type { MatchRuntime } from '@/game/runtime/MatchRuntime';

/** Pause menu / match-over flow: pointer lock in and out, training commands and navigation. */
export function useMatchControls(runtime: MatchRuntime | null) {
  const navigate = useNavigate();
  const paused = useHudStore((state) => state.paused);
  const matchOver = useHudStore((state) => state.match.phase === MatchPhase.MatchOver);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (matchOver && document.pointerLockElement) document.exitPointerLock();
  }, [matchOver]);

  const resume = () => {
    setStarted(true);
    void runtime?.input.requestLock();
  };

  return {
    paused,
    matchOver,
    firstTime: !started,
    resume,
    resetPoint: () => {
      runtime?.resetPoint();
      resume();
    },
    restart: () => {
      runtime?.restartMatch();
      resume();
    },
    exit: () => navigate('/'),
  };
}
