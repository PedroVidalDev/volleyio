import type { ReactNode } from 'react';

/** `center`: dialog over a light dim. `top-right`: popover under the lobby header, no dim. */
export type ModalPlacement = 'center' | 'top-right';

/** `md`: forms and settings. `lg`: wider content, such as the tutorial. */
export type ModalSize = 'md' | 'lg';

export interface ModalProps {
  title: string;
  onClose(): void;
  children: ReactNode;
  placement?: ModalPlacement;
  size?: ModalSize;
}
