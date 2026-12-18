import { Lightbulb } from 'lucide-react';
import { Fragment } from 'react';

import { Kbd } from '@/components/Kbd';

import { TUTORIAL_PANEL_ID } from '../../consts';
import type { LessonProps } from './types';

/** One fundamental: what it is for, how to do it key by key, and a tip. */
export const Lesson = ({ lesson, position, total }: LessonProps) => {
  const Icon = lesson.icon;
  return (
    <section
      id={TUTORIAL_PANEL_ID}
      role="tabpanel"
      aria-label={lesson.title}
      className="mt-4 flex animate-fade flex-col gap-4 rounded-2xl bg-mist p-5"
    >
      <header className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-team-a-deep to-[#4f46e5] text-white">
          <Icon className="h-6 w-6" strokeWidth={2.2} />
        </span>
        <div>
          <p className="eyebrow">
            Fundamento {position} de {total}
          </p>
          <h3 className="font-display text-2xl leading-tight font-semibold text-ink">{lesson.title}</h3>
          <p className="mt-1 text-sm text-ink-muted">{lesson.summary}</p>
        </div>
      </header>
      <ol className="grid gap-2">
        {lesson.moves.map((move) => (
          <li
            key={move.text}
            className="flex flex-col gap-2 rounded-xl bg-white p-3 ring-1 ring-ink/8 sm:flex-row sm:items-center sm:gap-4"
          >
            <span className="flex shrink-0 flex-wrap items-center gap-1.5 sm:w-48">
              {move.keys.map((key, index) => (
                <Fragment key={key}>
                  {index > 0 && <span className="text-xs font-semibold text-ink-muted">+</span>}
                  <Kbd>{key}</Kbd>
                </Fragment>
              ))}
            </span>
            <span className="text-sm text-ink">{move.text}</span>
          </li>
        ))}
      </ol>
      <p className="flex gap-2.5 rounded-xl bg-accent/20 p-3 text-sm text-ink ring-1 ring-accent-deep/30">
        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-accent-deep" />
        <span>
          <strong className="font-semibold">Dica:</strong> {lesson.tip}
        </span>
      </p>
    </section>
  );
};
