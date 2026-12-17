import { createMatchStats, type RankResult } from '@volleyio/shared';
import { describe, expect, it } from 'vitest';

import { deltaBreakdown, divisionChange, nextRevealStep, revealFrame } from './helpers';

const result = (before: number, after: number, delta: number, performance = 0): RankResult => ({
  won: delta > 0,
  before,
  after,
  delta,
  performance,
  stats: createMatchStats(),
  abandoned: false,
});

describe('rank reveal', () => {
  it('slides the bar inside the division when the rank stays', () => {
    const r = result(140, 164, 24);
    expect(divisionChange(r)).toBe(0);
    expect(revealFrame('start', r)).toMatchObject({ points: 140, pdl: 40, durationMs: 0 });
    expect(revealFrame('fill', r)).toMatchObject({ points: 140, pdl: 64 });
    expect(nextRevealStep('fill', 0)?.step).toBe('done');
  });

  it('fills to the top, shows the promotion, then fills the new division', () => {
    const r = result(290, 315, 25);
    expect(divisionChange(r)).toBe(1);
    expect(revealFrame('fill', r)).toMatchObject({ points: 290, pdl: 100 });
    expect(nextRevealStep('fill', 1)?.step).toBe('stage');
    expect(revealFrame('stage', r)).toMatchObject({ points: 315, pdl: 0, durationMs: 0 });
    expect(revealFrame('done', r)).toMatchObject({ points: 315, pdl: 15 });
  });

  it('drains to empty, shows the demotion, then drains the division below', () => {
    const r = result(305, 280, -25);
    expect(divisionChange(r)).toBe(-1);
    expect(revealFrame('fill', r)).toMatchObject({ points: 305, pdl: 0 });
    expect(revealFrame('stage', r)).toMatchObject({ points: 280, pdl: 100 });
    expect(revealFrame('done', r)).toMatchObject({ points: 280, pdl: 80 });
    expect(nextRevealStep('done', -1)).toBeNull();
  });

  it('explains the PDL from the result and the performance', () => {
    expect(deltaBreakdown(result(0, 24, 24, 0.4))).toBe('Vitória +20 · Boa atuação +4');
    expect(deltaBreakdown(result(100, 88, -12, 0.8))).toBe('Derrota −20 · Atuação brilhante +8');
    expect(deltaBreakdown(result(100, 70, -30, -1))).toBe('Derrota −20 · Atuação ruim −10');
  });
});
