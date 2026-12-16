import type { ModeButtonTone } from './types';

/** `subtitle`: ink-muted is too light on yellow, so the primary tone uses a darker ink. */
export const MODE_TONE_CLASS: Record<ModeButtonTone, { button: string; icon: string; subtitle: string }> = {
  primary: {
    button:
      'bg-linear-to-b from-accent-light to-accent ' +
      'shadow-[inset_0_1px_0_rgb(255_255_255/0.7),0_4px_0_var(--color-accent-deep),0_16px_28px_-14px_rgb(232_162_0/0.95)] ' +
      'active:shadow-[inset_0_1px_0_rgb(255_255_255/0.7),0_1px_0_var(--color-accent-deep)]',
    icon: 'bg-ink text-accent',
    subtitle: 'text-ink/80',
  },
  secondary: {
    button:
      'bg-white ring-1 ring-ink/10 shadow-[0_3px_0_rgb(42_35_64/0.12),0_14px_24px_-16px_rgb(42_35_64/0.6)] ' +
      'hover:ring-ink/20 active:shadow-[0_1px_0_rgb(42_35_64/0.12)]',
    icon: 'bg-linear-to-br from-team-b-deep to-[#e11d48] text-white',
    subtitle: 'text-ink-muted',
  },
  tertiary: {
    button:
      'bg-white ring-1 ring-ink/10 shadow-[0_3px_0_rgb(42_35_64/0.12),0_14px_24px_-16px_rgb(42_35_64/0.6)] ' +
      'hover:ring-ink/20 active:shadow-[0_1px_0_rgb(42_35_64/0.12)]',
    icon: 'bg-linear-to-br from-team-a-deep to-[#4f46e5] text-white',
    subtitle: 'text-ink-muted',
  },
};
