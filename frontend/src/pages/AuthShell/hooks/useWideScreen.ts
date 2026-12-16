import { useSyncExternalStore } from 'react';

import { WIDE_SCREEN_QUERY } from '../consts';

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia(WIDE_SCREEN_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function isWideScreen(): boolean {
  return window.matchMedia(WIDE_SCREEN_QUERY).matches;
}

/** Whether the window has room for the game preview, following resizes. */
export function useWideScreen(): boolean {
  return useSyncExternalStore(subscribe, isWideScreen);
}
