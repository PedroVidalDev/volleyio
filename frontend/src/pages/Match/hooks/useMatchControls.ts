import { MatchPhase } from '@volleyio/shared';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { leaveHeldRoom } from '@/colyseus/roomSession';
import { useAudioSettingsContext } from '@/contexts/AudioSettingsContext';
import { useGameAudio } from '@/game/audio/useGameAudio';
import { useHudStore } from '@/game/runtime/hudStore';
import type { MatchRuntime } from '@/game/runtime/MatchRuntime';
import { isAutoStart } from '@/utils/matchStart';

import { matchStakes, rematchMode } from '../helpers';
import type { MatchMode } from '../types';

/** Pause menu / match-over flow: pointer lock in and out, training or rematch commands and navigation. */
export function useMatchControls(runtime: MatchRuntime | null, mode: MatchMode) {
  const navigate = useNavigate();
  const paused = useHudStore((state) => state.paused);
  const matchOver = useHudStore((state) => state.match.phase === MatchPhase.MatchOver);
  const isHost = useHudStore((state) => state.match.localIsHost);
  const ranked = useHudStore((state) => state.match.ranked);
  const [started, setStarted] = useState(false);
  const autoStart = isAutoStart(useLocation().state);
  // Hides the first menu while the automatic start below is trying to capture the mouse.
  const [autoStarting, setAutoStarting] = useState(autoStart);
  const { settings: audioSettings, updateSettings: updateAudioSettings } = useAudioSettingsContext();
  useGameAudio(audioSettings);

  useEffect(() => {
    if (matchOver && document.pointerLockElement) document.exitPointerLock();
  }, [matchOver]);

  // Opened by "Jogar" in the lobby: that click still lets the page capture the mouse, so the match
  // starts at once. When the browser refuses, the "Pronto?" menu shows up as usual.
  useEffect(() => {
    if (!runtime || !autoStart) return;
    void runtime.input.requestLock().then(() => {
      if (runtime.input.locked) setStarted(true);
      setAutoStarting(false);
    });
  }, [runtime, autoStart]);

  const resume = () => {
    setStarted(true);
    void runtime?.input.requestLock();
  };

  return {
    paused: paused && !autoStarting,
    matchOver,
    rematch: rematchMode(mode, isHost),
    stakes: matchStakes(mode, ranked),
    firstTime: !started,
    audioSettings,
    updateAudioSettings,
    resume,
    resetPoint: () => {
      runtime?.resetPoint();
      resume();
    },
    restart: () => {
      if (mode === 'training') runtime?.restartMatch();
      else runtime?.requestRematch();
      resume();
    },
    exit: () => {
      if (mode !== 'training') leaveHeldRoom();
      navigate('/');
    },
  };
}
