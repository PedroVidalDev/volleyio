import type { AudioMix, SoundName } from './types';

export const SOUND_NAMES: readonly SoundName[] = [
  'bump',
  'spike',
  'block',
  'dig',
  'dive',
  'jump',
  'serve',
  'net',
  'ground',
  'whistle',
  'whistleShort',
  'pointWon',
  'pointLost',
  'victory',
  'defeat',
  'stamina',
  'rankUp',
  'rankDown',
];
/** Optional overrides: public/audio/<name>.ogg or .mp3 (e.g. spike.ogg, music.mp3). */
export const MUSIC_NAME = 'music';
export const OVERRIDE_EXTENSIONS = ['ogg', 'mp3'] as const;
export const OVERRIDE_BASE_URL = '/audio/';

/** Used until the page applies the player's saved mix. */
export const DEFAULT_MIX: AudioMix = { master: 0.8, music: 0.5, sfx: 0.8, muted: false };
/** The same sound retriggered faster than this is dropped (e.g. two bursts in one frame). */
export const MIN_REPEAT_SECONDS = 0.04;
export const MUSIC_FADE_SECONDS = 0.6;

/** Lobby loop: 112 BPM eighth notes, C – G – Am – F, one bar each (32 steps). */
export const MUSIC_STEP_SECONDS = 60 / 112 / 2;
export const MUSIC_LOOKAHEAD_SECONDS = 0.3;
export const MUSIC_SCHEDULER_MS = 100;
export const MUSIC_BASS: readonly number[] = [48, 43, 45, 41];
export const MUSIC_CHORDS: readonly (readonly number[])[] = [
  [60, 64, 67],
  [59, 62, 67],
  [57, 60, 64],
  [57, 60, 65],
];
export const MUSIC_MELODY: readonly (number | null)[] = [
  76,
  null,
  79,
  81,
  79,
  null,
  76,
  74,
  74,
  null,
  79,
  null,
  83,
  81,
  79,
  null,
  81,
  null,
  76,
  79,
  81,
  null,
  84,
  81,
  79,
  77,
  76,
  null,
  74,
  null,
  72,
  null,
];
/** Bass hits inside each bar (eighth-note steps). */
export const MUSIC_BASS_STEPS: readonly number[] = [0, 3, 4, 6];
