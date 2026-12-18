import { X } from 'lucide-react';
import { useEffect } from 'react';

import { Button } from '@/components/Button';

import { MODAL_PLACEMENT_CLASS, MODAL_SIZE_CLASS } from './consts';
import type { ModalProps } from './types';

/** Solid white dialog; closes on Escape or a click outside it. */
export const Modal = ({ title, onClose, children, placement = 'center', size = 'md' }: ModalProps) => {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className={`fixed inset-0 z-20 flex animate-fade ${MODAL_PLACEMENT_CLASS[placement]}`} onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`max-h-full w-full ${MODAL_SIZE_CLASS[size]} animate-pop overflow-y-auto rounded-3xl bg-white p-6 shadow-[0_4px_12px_-4px_rgb(42_35_64/0.2),0_28px_60px_-20px_rgb(42_35_64/0.55)] ring-1 ring-ink/8`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold text-ink">{title}</h2>
          <Button variant="ghost" size="icon" className="-mr-2" onClick={onClose} aria-label="Fechar">
            <X />
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
};
