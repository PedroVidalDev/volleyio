import type { ModalPlacement, ModalSize } from './types';

export const MODAL_PLACEMENT_CLASS: Record<ModalPlacement, string> = {
  center: 'items-center justify-center bg-ink/20 p-6',
  'top-right': 'items-start justify-end px-4 pt-20 pb-4',
};

export const MODAL_SIZE_CLASS: Record<ModalSize, string> = {
  md: 'max-w-md',
  lg: 'max-w-2xl',
};
