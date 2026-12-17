import { useSyncExternalStore } from 'react';

import { audio } from './AudioManager';

const subscribe = (listener: () => void) => audio.subscribeBlocked(listener);
const getBlocked = () => audio.blocked;

/** Whether the browser is still holding the audio until the player interacts with the page. */
export function useAudioBlocked(): boolean {
  return useSyncExternalStore(subscribe, getBlocked);
}
