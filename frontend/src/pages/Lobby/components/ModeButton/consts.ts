import type { ModeButtonTone } from './types';

/** The primary tone matches the primary button: deep blue with white text. */
export const MODE_TONE_CLASS: Record<ModeButtonTone, { button: string; icon: string; subtitle: string }> = {
  primary: {
    button:
      'bg-linear-to-b from-team-a-deep to-[#1d4ed8] text-white ' +
      'shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_4px_0_#1e3a8a,0_16px_28px_-14px_rgb(37_99_235/0.9)] ' +
      'active:shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_1px_0_#1e3a8a]',
    icon: 'bg-ink text-accent',
    subtitle: 'text-blue-50',
  },
  secondary: {
    button:
      'bg-white text-ink ring-1 ring-ink/10 shadow-[0_3px_0_rgb(42_35_64/0.12),0_14px_24px_-16px_rgb(42_35_64/0.6)] ' +
      'hover:ring-ink/20 active:shadow-[0_1px_0_rgb(42_35_64/0.12)]',
    icon: 'bg-linear-to-br from-team-b-deep to-[#e11d48] text-white',
    subtitle: 'text-ink-muted',
  },
  tertiary: {
    button:
      'bg-white text-ink ring-1 ring-ink/10 shadow-[0_3px_0_rgb(42_35_64/0.12),0_14px_24px_-16px_rgb(42_35_64/0.6)] ' +
      'hover:ring-ink/20 active:shadow-[0_1px_0_rgb(42_35_64/0.12)]',
    icon: 'bg-linear-to-br from-team-a-deep to-[#4f46e5] text-white',
    subtitle: 'text-ink-muted',
  },
};
