import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

import type { FriendCodeProps } from './types';

const COPIED_FEEDBACK_MS = 1800;

/** The player's own 6-digit code, ready to share. */
export const FriendCode = ({ code }: FriendCodeProps) => {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    void navigator.clipboard?.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
    });
  };

  return (
    <div className="flex items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-white">
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold tracking-wider text-white/75 uppercase">Seu código de amigo</span>
        <span className="block font-display text-2xl font-semibold tracking-[0.25em] tabular-nums">{code}</span>
      </span>
      <button
        type="button"
        onClick={copy}
        title="Copiar código"
        aria-label="Copiar código"
        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-white/12 transition hover:bg-white/20 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/35"
      >
        {copied ? <Check className="h-5 w-5 text-accent" /> : <Copy className="h-5 w-5" />}
      </button>
    </div>
  );
};
