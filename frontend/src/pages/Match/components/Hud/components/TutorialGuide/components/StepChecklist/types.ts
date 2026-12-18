import type { TutorialStepCopy } from '../../types';

export interface StepChecklistProps {
  steps: readonly TutorialStepCopy[];
  /** Index of the current step (steps.length once every step is done). */
  current: number;
  /** The current step was just done. */
  currentDone: boolean;
}
