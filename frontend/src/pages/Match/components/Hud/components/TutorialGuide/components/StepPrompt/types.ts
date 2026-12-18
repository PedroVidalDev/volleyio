import type { TutorialMiss } from '@volleyio/shared';

import type { TutorialStepCopy } from '../../types';

export interface StepPromptProps {
  copy: TutorialStepCopy;
  /** 1-based position of the step. */
  position: number;
  total: number;
  /** Just done: the next step starts in a moment. */
  done: boolean;
  miss: TutorialMiss;
}
