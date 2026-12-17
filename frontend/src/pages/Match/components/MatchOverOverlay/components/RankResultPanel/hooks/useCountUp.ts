import { useLayoutEffect, useRef } from 'react';

import { easeOutCubic } from '../helpers';

/**
 * Counts the number in the returned span up (or down) to `value` over `durationMs`, in step with
 * the bar. Written straight to the DOM on each animation frame: no re-render per frame.
 */
export function useCountUp(value: number, durationMs: number) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const write = (next: number) => {
      shown.current = next;
      element.textContent = String(next);
    };
    const from = shown.current;
    if (durationMs <= 0 || from === value) {
      write(value);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      write(Math.round(from + (value - from) * easeOutCubic(t)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, durationMs]);

  return ref;
}
