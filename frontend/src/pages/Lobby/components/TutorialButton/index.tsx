import { ChevronRight, GraduationCap } from 'lucide-react';

import type { TutorialButtonProps } from './types';

/** Lighter lobby entry for the interactive tutorial, under the room code form. */
export const TutorialButton = ({ onClick }: TutorialButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    className="group flex w-full cursor-pointer items-center gap-3 rounded-2xl bg-accent/15 py-2.5 pr-3 pl-2.5 text-left ring-1 ring-accent-deep/25 transition duration-150 hover:bg-accent/25 focus:outline-none focus-visible:ring-4 focus-visible:ring-team-a/35"
  >
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink text-accent">
      <GraduationCap className="h-5 w-5" strokeWidth={2.2} />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block font-display leading-tight font-semibold text-ink">Tutorial: como jogar</span>
      <span className="block text-xs text-ink-muted">
        Na quadra: saque, recepção, peixinho, levantamento, bloqueio e corte
      </span>
    </span>
    <ChevronRight className="h-5 w-5 shrink-0 text-ink/40 transition group-hover:translate-x-1 group-hover:text-ink" />
  </button>
);
