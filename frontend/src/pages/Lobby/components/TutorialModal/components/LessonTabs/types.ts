import type { TutorialLesson } from '../../types';

export interface LessonTabsProps {
  lessons: readonly TutorialLesson[];
  current: number;
  onSelect(index: number): void;
}
