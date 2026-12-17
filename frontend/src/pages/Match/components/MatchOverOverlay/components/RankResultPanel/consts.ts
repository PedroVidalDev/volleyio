import type { PerformanceLabel, StatItem } from './types';

/** Lets the match-over card settle before the bar moves. */
export const START_DELAY_MS = 700;
export const FILL_MS = 1100;
/** Pause between the bar reaching its end and the promotion / demotion scene. */
export const SETTLE_MS = 250;
/** The scenes close by themselves once they played out (or earlier, on a click). */
export const STAGE_MS = { promoted: 4500, demoted: 5800 };

export const STAT_ITEMS: readonly StatItem[] = [
  { key: 'kills', label: 'Cortes' },
  { key: 'aces', label: 'Aces' },
  { key: 'blocks', label: 'Bloqueios' },
  { key: 'receptions', label: 'Recepções' },
  { key: 'digs', label: 'Defesas' },
  { key: 'assists', label: 'Assistências' },
  { key: 'errors', label: 'Erros' },
];

/** Best first: the first one the score reaches is used. */
export const PERFORMANCE_LABELS: readonly PerformanceLabel[] = [
  { min: 0.6, label: 'Atuação brilhante' },
  { min: 0.2, label: 'Boa atuação' },
  { min: -0.2, label: 'Atuação regular' },
  { min: -0.6, label: 'Atuação fraca' },
];
export const WORST_PERFORMANCE_LABEL = 'Atuação ruim';
