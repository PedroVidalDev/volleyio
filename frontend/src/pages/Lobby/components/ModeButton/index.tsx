import { ChevronRight } from 'lucide-react';

import { MODE_TONE_CLASS } from './consts';
import type { ModeButtonProps } from './types';

/** Big lobby action: icon tile, title and a one-line description. */
export const ModeButton = ({ tone, icon: Icon, title, subtitle, onClick, disabled = false }: ModeButtonProps) => {
  const style = MODE_TONE_CLASS[tone];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`group flex w-full cursor-pointer items-center gap-4 rounded-2xl p-3 pr-4 text-left transition duration-150 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-4 focus-visible:ring-team-a/35 active:translate-y-[3px] disabled:pointer-events-none disabled:bg-none disabled:bg-ink/8 disabled:text-ink disabled:shadow-none disabled:ring-0 ${style.button}`}
    >
      <span
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl group-disabled:grayscale ${style.icon}`}
      >
        <Icon className="h-6 w-6" strokeWidth={2.2} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg leading-tight font-semibold">{title}</span>
        <span className={`block text-sm group-disabled:text-ink-muted ${style.subtitle}`}>{subtitle}</span>
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 opacity-50 transition group-hover:translate-x-1 group-hover:opacity-100" />
    </button>
  );
};
