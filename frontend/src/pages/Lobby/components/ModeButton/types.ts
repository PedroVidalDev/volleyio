import type { LucideIcon } from 'lucide-react';

export type ModeButtonTone = 'primary' | 'secondary';

export interface ModeButtonProps {
  tone: ModeButtonTone;
  icon: LucideIcon;
  title: string;
  subtitle: string;
  onClick(): void;
  disabled?: boolean;
}
