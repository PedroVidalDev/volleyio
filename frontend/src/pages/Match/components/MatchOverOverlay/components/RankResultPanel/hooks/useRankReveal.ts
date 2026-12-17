import type { RankResult } from '@volleyio/shared';
import { useEffect, useState } from 'react';

import { audio } from '@/game/audio/AudioManager';

import { divisionChange, nextRevealStep, revealFrame } from '../helpers';
import type { RevealStep } from '../types';

/** Steps through the reveal on timers; the promotion / demotion scene can be closed early. */
export function useRankReveal(result: RankResult) {
  const [step, setStep] = useState<RevealStep>('start');
  const change = divisionChange(result);

  useEffect(() => {
    if (step === 'stage') audio.play(change > 0 ? 'rankUp' : 'rankDown');
    const next = nextRevealStep(step, change);
    if (!next) return;
    const timer = window.setTimeout(() => setStep(next.step), next.delayMs);
    return () => window.clearTimeout(timer);
  }, [step, change]);

  return {
    step,
    change,
    frame: revealFrame(step, result),
    closeStage: () => setStep('done'),
  };
}
