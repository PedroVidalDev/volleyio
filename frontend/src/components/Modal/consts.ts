import type { ModalPlacement } from './types';

export const MODAL_PLACEMENT_CLASS: Record<ModalPlacement, string> = {
  center: 'items-center justify-center bg-ink/20 p-6',
  'top-right': 'items-start justify-end px-4 pt-20 pb-4',
};
