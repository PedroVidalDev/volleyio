import type { ButtonSize, ButtonVariant } from './types';

/** Disabled buttons turn a flat grey with readable text (fading them made yellow-on-white illegible). */
export const BUTTON_BASE_CLASS =
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl font-display font-semibold tracking-wide ' +
  'cursor-pointer transition duration-150 focus:outline-none focus-visible:ring-4 focus-visible:ring-team-a/35 ' +
  'disabled:pointer-events-none disabled:bg-none disabled:bg-ink/8 disabled:text-ink-muted disabled:shadow-none ' +
  'disabled:ring-0 [&_svg]:h-[1.15em] [&_svg]:w-[1.15em] [&_svg]:shrink-0';

export const BUTTON_SIZE_CLASS: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-1.5 text-sm',
  md: 'px-5 py-2.5 text-base',
  lg: 'px-6 py-3.5 text-lg',
  icon: 'h-11 w-11 text-lg',
  'icon-sm': 'h-8 w-8 text-sm',
};

/**
 * Glossy toy buttons: a coloured bottom edge that "presses in" when clicked. The primary one is deep
 * blue with white text (at least 5:1): text on the bright yellow it used to be was tiring to read.
 */
export const BUTTON_VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary:
    'bg-linear-to-b from-team-a-deep to-[#1d4ed8] text-white ' +
    'shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_4px_0_#1e3a8a,0_14px_24px_-12px_rgb(37_99_235/0.8)] ' +
    'hover:-translate-y-0.5 hover:brightness-110 active:translate-y-[3px] ' +
    'active:shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_1px_0_#1e3a8a]',
  secondary:
    'bg-white text-ink ring-1 ring-ink/10 shadow-[0_3px_0_rgb(42_35_64/0.12),0_12px_20px_-14px_rgb(42_35_64/0.6)] ' +
    'hover:-translate-y-0.5 hover:ring-ink/20 active:translate-y-0.5 active:shadow-[0_1px_0_rgb(42_35_64/0.12)]',
  ghost: 'text-ink-muted hover:bg-ink/6 hover:text-ink active:bg-ink/10',
  danger:
    'bg-red-700 text-white shadow-[0_3px_0_#7f1d1d] hover:-translate-y-0.5 hover:bg-red-800 ' +
    'active:translate-y-0.5 active:shadow-[0_1px_0_#7f1d1d]',
};
