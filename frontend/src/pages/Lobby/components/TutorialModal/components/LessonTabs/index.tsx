import type { KeyboardEvent } from 'react';

import { TUTORIAL_PANEL_ID } from '../../consts';
import { tabAfterKey } from './helpers';
import type { LessonTabsProps } from './types';

/** One tab per fundamental; the arrow keys move between them. */
export const LessonTabs = ({ lessons, current, onSelect }: LessonTabsProps) => {
  const moveWithArrows = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = tabAfterKey(event.key, current, lessons.length);
    if (next === null) return;
    event.preventDefault();
    onSelect(next);
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label="Fundamentos"
      className="grid grid-cols-3 gap-2 sm:grid-cols-6"
      onKeyDown={moveWithArrows}
    >
      {lessons.map((lesson, index) => {
        const Icon = lesson.icon;
        const selected = index === current;
        return (
          <button
            key={lesson.id}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={TUTORIAL_PANEL_ID}
            tabIndex={selected ? 0 : -1}
            onClick={() => onSelect(index)}
            className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl px-1 py-2 text-xs font-semibold transition duration-150 focus:outline-none focus-visible:ring-4 focus-visible:ring-team-a/35 ${selected ? 'bg-ink text-white shadow-[0_3px_0_rgb(42_35_64/0.35)]' : 'bg-mist text-ink-muted hover:bg-ink/8 hover:text-ink'}`}
          >
            <Icon className={`h-5 w-5 ${selected ? 'text-accent' : ''}`} strokeWidth={2.2} />
            {lesson.title}
          </button>
        );
      })}
    </div>
  );
};
