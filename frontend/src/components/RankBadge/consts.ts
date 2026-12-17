import { RankTier } from '@volleyio/shared';

import type { TierPalette } from './types';

/** Shapes on an 80×80 canvas: the shield in the middle, room for wings on the sides and a crown on top. */
export const SHIELD_PATH = 'M40 10 L64 18 V40 C64 57 53 68 40 75 C27 68 16 57 16 40 V18 Z';
export const SHIELD_INNER_PATH = 'M40 16 L58 22 V40 C58 53 50 62 40 68 C30 62 22 53 22 40 V22 Z';
export const SHIELD_GLOSS_PATH = 'M40 13 L61 20 V36 C50 33 30 33 19 36 V20 Z';
export const WING_PATH = 'M17 24 C8 24 3 31 2 40 C7 37 11 36 16 37 C10 40 6 46 6 53 C10 49 13 47 17 47 Z';
/** Mirrors the left wing onto the right side. */
export const MIRROR_X = 'matrix(-1 0 0 1 80 0)';
export const CROWN_PATH = 'M27 13 L28 3 L34 8 L40 1 L46 8 L52 3 L53 13 Z';
/** Iron is a plain riveted plate. */
export const RIVETS: ReadonlyArray<readonly [number, number]> = [
  [19, 23],
  [61, 23],
  [20, 47],
  [60, 47],
];
export const DIVISION_NUMERAL = ['I', 'II', 'III'];
export const NUMERAL_FONT = "Georgia, 'Times New Roman', serif";

export const TIER_PALETTE: Record<RankTier, TierPalette> = {
  [RankTier.Iron]: { light: '#c4bab2', mid: '#857a72', dark: '#4f4641', rim: '#2e2724' },
  [RankTier.Silver]: { light: '#f4f7fc', mid: '#bcc6d6', dark: '#7d899e', rim: '#465063' },
  [RankTier.Gold]: { light: '#fff3b0', mid: '#ffcc33', dark: '#d98e00', rim: '#7c4f00' },
};
