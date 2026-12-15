import { useEffect } from 'react';

import { audio } from './AudioManager';
import type { AudioMix } from './types';

/** Keeps the AudioManager on the player's mix and, when asked, plays the lobby music while mounted. */
export function useGameAudio(mix: AudioMix, playMusic = false): void {
  useEffect(() => audio.applyMix(mix), [mix]);

  useEffect(() => {
    if (!playMusic) return;
    audio.startMusic();
    return () => audio.stopMusic();
  }, [playMusic]);
}
