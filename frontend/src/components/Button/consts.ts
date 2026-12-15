import type { ButtonVariant } from './types';

export const BUTTON_BASE_CLASS =
  'inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold tracking-wide transition ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer';

export const BUTTON_VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-slate-900 shadow-lg shadow-black/30 hover:brightness-110 active:brightness-95',
  secondary: 'bg-white/10 text-white ring-1 ring-white/20 backdrop-blur hover:bg-white/20',
  ghost: 'text-white/80 hover:bg-white/10 hover:text-white',
};
