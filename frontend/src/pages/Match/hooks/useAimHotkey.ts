import { useEffect } from 'react';

import { useHudStore } from '@/game/runtime/hudStore';

const AIM_HOTKEY = 'F5';

/** F5 shows or hides the aim during a match, instead of reloading the page (which would leave it). */
export function useAimHotkey(): void {
  const toggleAim = useHudStore((state) => state.toggleAim);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== AIM_HOTKEY) return;
      event.preventDefault();
      if (!event.repeat) toggleAim();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleAim]);
}
