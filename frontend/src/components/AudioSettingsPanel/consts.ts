import type { AudioLevels } from './types';

export const VOLUME_SLIDERS: ReadonlyArray<{ key: Exclude<keyof AudioLevels, 'muted'>; label: string }> = [
  { key: 'master', label: 'Geral' },
  { key: 'music', label: 'Música' },
  { key: 'sfx', label: 'Efeitos' },
];
