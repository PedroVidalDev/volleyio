import type { ButtonVariant } from './types';

export const BUTTON_BASE_CLASS =
  'inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-base font-bold tracking-wide transition ' +
  'cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-accent/70 ' +
  'disabled:cursor-not-allowed disabled:opacity-50';

/** Chunky toy buttons: ink outline + hard bottom shadow that "presses in" when clicked. */
export const BUTTON_VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary:
    'border-[3px] border-ink bg-accent text-ink shadow-[0_5px_0_var(--color-ink)] hover:-translate-y-0.5 ' +
    'hover:brightness-105 active:translate-y-1 active:shadow-[0_1px_0_var(--color-ink)]',
  secondary:
    'border-[3px] border-ink bg-white text-ink shadow-[0_4px_0_var(--color-ink)] hover:-translate-y-0.5 ' +
    'hover:bg-sky-light active:translate-y-1 active:shadow-[0_1px_0_var(--color-ink)]',
  ghost: 'text-ink/70 underline-offset-4 hover:text-ink hover:underline',
};
