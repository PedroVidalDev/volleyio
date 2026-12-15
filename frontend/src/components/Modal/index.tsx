import { X } from 'lucide-react';
import { useEffect } from 'react';

import { Button } from '@/components/Button';

import type { ModalProps } from './types';

/** Frosted dialog over a blurred backdrop; closes on Escape or backdrop click. */
export const Modal = ({ title, onClose, children }: ModalProps) => {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-20 flex animate-fade items-center justify-center bg-ink/35 p-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="glass-panel w-full max-w-md animate-pop p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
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
