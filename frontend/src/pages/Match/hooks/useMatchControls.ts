import { MatchPhase } from '@volleyio/shared';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import { leaveHeldRoom } from '@/colyseus/roomSession';
import { useAudioSettingsContext } from '@/contexts/AudioSettingsContext';
import { useGameAudio } from '@/game/audio/useGameAudio';
import { useHudStore } from '@/game/runtime/hudStore';
import type { MatchRuntime } from '@/game/runtime/MatchRuntime';

import { rematchMode } from '../helpers';
import type { MatchMode } from '../types';

/** Pause menu / match-over flow: pointer lock in and out, training or rematch commands and navigation. */
export function useMatchControls(runtime: MatchRuntime | null, mode: MatchMode) {
  const navigate = useNavigate();
  const paused = useHudStore((state) => state.paused);
  const matchOver = useHudStore((state) => state.match.phase === MatchPhase.MatchOver);
  const isHost = useHudStore((state) => state.match.localIsHost);
  const [started, setStarted] = useState(false);
  const { settings: audioSettings, updateSettings: updateAudioSettings } = useAudioSettingsContext();
  useGameAudio(audioSettings);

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
    rematch: rematchMode(mode, isHost),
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
