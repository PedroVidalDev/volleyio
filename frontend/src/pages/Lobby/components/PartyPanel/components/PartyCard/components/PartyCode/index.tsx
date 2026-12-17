import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

import type { PartyCodeProps } from './types';

const COPIED_FEEDBACK_MS = 1800;

/** The party's code, copied with one click so others can join with it. */
export const PartyCode = ({ code }: PartyCodeProps) => {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    void navigator.clipboard?.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
    });
  };

  return (
    <button
      type="button"
      onClick={copy}
      title="Copiar código da party"
      aria-label={`Copiar código da party ${code}`}
      className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-white/15 px-2 py-1 font-display text-sm font-semibold tracking-[0.18em] transition hover:bg-white/25 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/35"
    >
      {code}
      {copied ? <Check className="h-3.5 w-3.5 text-accent" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
};
