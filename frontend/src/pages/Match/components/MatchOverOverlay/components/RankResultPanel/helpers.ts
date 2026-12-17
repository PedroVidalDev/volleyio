import { PDL_PER_DIVISION, RANK_BASE_DELTA, rankFromPoints, type RankResult } from '@volleyio/shared';

import { FILL_MS, PERFORMANCE_LABELS, SETTLE_MS, STAGE_MS, START_DELAY_MS, WORST_PERFORMANCE_LABEL } from './consts';
import type { RevealFrame, RevealStep } from './types';

/** 1 when the result promoted the player, -1 when it demoted them, 0 when they kept their division. */
export function divisionChange(result: RankResult): number {
  return Math.sign(rankFromPoints(result.after).index - rankFromPoints(result.before).index);
}

/** Badge and bar of each step: across a division change the bar runs to its end, then restarts. */
export function revealFrame(step: RevealStep, result: RankResult): RevealFrame {
  const change = divisionChange(result);
  const afterPdl = rankFromPoints(result.after).pdl;
  switch (step) {
    case 'start':
      return { points: result.before, pdl: rankFromPoints(result.before).pdl, durationMs: 0 };
    case 'fill':
      return {
        points: result.before,
        pdl: change > 0 ? PDL_PER_DIVISION : change < 0 ? 0 : afterPdl,
        durationMs: FILL_MS,
      };
    case 'stage':
      return { points: result.after, pdl: change > 0 ? 0 : PDL_PER_DIVISION, durationMs: 0 };
    case 'done':
      return { points: result.after, pdl: afterPdl, durationMs: FILL_MS };
  }
}

/** The step after `step` and how long `step` lasts; null once the reveal is over. */
export function nextRevealStep(step: RevealStep, change: number): { step: RevealStep; delayMs: number } | null {
  if (step === 'start') return { step: 'fill', delayMs: START_DELAY_MS };
  if (step === 'fill') return { step: change === 0 ? 'done' : 'stage', delayMs: FILL_MS + SETTLE_MS };
  if (step === 'stage') return { step: 'done', delayMs: change > 0 ? STAGE_MS.promoted : STAGE_MS.demoted };
  return null;
}

/** 4 → "+4", -3 → "−3" (typographic minus). */
export function formatSigned(value: number): string {
  return value >= 0 ? `+${value}` : `−${Math.abs(value)}`;
}

/** Where the PDL came from: "Vitória +20 · Boa atuação +4". */
export function deltaBreakdown(result: RankResult): string {
  const base = result.won ? RANK_BASE_DELTA : -RANK_BASE_DELTA;
  const performance =
    PERFORMANCE_LABELS.find((entry) => result.performance >= entry.min)?.label ?? WORST_PERFORMANCE_LABEL;
  return `${result.won ? 'Vitória' : 'Derrota'} ${formatSigned(base)} · ${performance} ${formatSigned(result.delta - base)}`;
}

/** Same curve as the bar's CSS transition. */
export function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}
