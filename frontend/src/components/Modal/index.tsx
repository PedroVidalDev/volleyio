import { useEffect } from 'react';

import type { ModalProps } from './types';

/** Sticker-style dialog over a tinted backdrop; closes on Escape or backdrop click. */
export const Modal = ({ title, onClose, children }: ModalProps) => {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-sky/50 p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="cartoon-panel w-full max-w-md p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="cartoon-title text-3xl">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full border-[3px] border-ink bg-white px-2.5 text-lg font-bold text-ink"
            aria-label="Fechar"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};
