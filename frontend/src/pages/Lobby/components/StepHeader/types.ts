import type { LucideIcon } from 'lucide-react';

export interface StepHeaderProps {
  icon: LucideIcon;
  /** Background and text colour of the icon tile. */
  iconClassName: string;
  title: string;
  subtitle: string;
  onBack: () => void;
}
