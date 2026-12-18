import type { TutorialLesson } from '../../types';

export interface LessonProps {
  lesson: TutorialLesson;
  /** 1-based place of the lesson among `total`. */
  position: number;
  total: number;
}
