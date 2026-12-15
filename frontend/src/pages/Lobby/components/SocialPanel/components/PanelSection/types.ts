import type { ReactNode } from 'react';

export interface PanelSectionProps {
  title: string;
  /** Shown next to the title, e.g. how many friends are online. */
  aside?: ReactNode;
  children: ReactNode;
}
