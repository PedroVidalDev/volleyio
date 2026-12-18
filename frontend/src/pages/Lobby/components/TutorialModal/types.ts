import type { LucideIcon } from 'lucide-react';

/** One way to play the fundamental: the keys pressed together and what happens. */
export interface LessonMove {
  keys: readonly string[];
  text: string;
}

export interface TutorialLesson {
  id: string;
  title: string;
  icon: LucideIcon;
  summary: string;
  moves: readonly LessonMove[];
  tip: string;
}

export interface TutorialModalProps {
  onClose(): void;
  /** Opens the training setup; left out where the lobby cannot show it (inside a private room). */
  onPractice?(): void;
}
