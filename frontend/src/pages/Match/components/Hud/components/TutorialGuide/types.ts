import type { TutorialMiss } from '@volleyio/shared';

/** One instruction line: the keys to press and what they do. */
export interface TutorialMove {
  keys: readonly string[];
  text: string;
}

/** What the guide shows for one tutorial step. */
export interface TutorialStepCopy {
  /** Short name in the checklist. */
  label: string;
  title: string;
  /** The situation, when the moves alone do not explain it. */
  goal?: string;
  moves: readonly TutorialMove[];
  /** What to change after a miss, by TutorialMiss. */
  hints: Partial<Record<TutorialMiss, string>>;
}
