import type { KbdProps } from './types';

/** A key or mouse button, drawn as a small raised keycap. */
export const Kbd = ({ children }: KbdProps) => (
  <kbd className="rounded-lg bg-white px-2 py-0.5 font-display text-xs font-semibold text-ink shadow-[0_2px_0_rgb(42_35_64/0.15)] ring-1 ring-ink/12">
    {children}
  </kbd>
);
