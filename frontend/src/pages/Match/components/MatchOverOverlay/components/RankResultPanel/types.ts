import type { PlayerMatchStats, RankResult } from '@volleyio/shared';

export interface RankResultPanelProps {
  result: RankResult;
}

/**
 * The reveal: the old rank, its bar sliding by the PDL won or lost, then (on a division change) the
 * promotion or demotion scene, and the new rank's bar filling up to its PDL.
 */
export type RevealStep = 'start' | 'fill' | 'stage' | 'done';

/** What the panel shows during a step. */
export interface RevealFrame {
  /** Rank points whose badge and label are shown. */
  points: number;
  /** Where the bar is heading, and how long it takes to get there. */
  pdl: number;
  durationMs: number;
}

export interface StatItem {
  key: Exclude<keyof PlayerMatchStats, 'pointsPlayed'>;
  label: string;
}

export interface PerformanceLabel {
  /** Lowest performance score (-1..1) earning this label. */
  min: number;
  label: string;
}
