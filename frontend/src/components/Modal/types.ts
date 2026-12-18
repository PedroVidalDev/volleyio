import type { ReactNode } from 'react';

/** `center`: dialog over a light dim. `top-right`: popover under the lobby header, no dim. */
export type ModalPlacement = 'center' | 'top-right';

export interface ModalProps {
  title: string;
  onClose(): void;
  children: ReactNode;
  placement?: ModalPlacement;
}
