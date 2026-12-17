import type { BannerTone } from '../../../../types';

/** Entrance of a point banner: a burst for a point won, a heavy drop and head shake for one lost. */
export const TONE_ANIMATION: Record<BannerTone, string> = {
  won: 'motion-safe:animate-cheer',
  lost: 'motion-safe:animate-slump',
};
