import { Check } from 'lucide-react';

import type { StepChecklistProps } from './types';

/** Every step of the tutorial on the right of the screen, checked off as the player does them. */
export const StepChecklist = ({ steps, current, currentDone }: StepChecklistProps) => {
  const doneCount = current + (currentDone ? 1 : 0);
  return (
    <section className="hud-panel absolute top-1/2 right-4 w-52 -translate-y-1/2 rounded-2xl p-3">
      <h2 className="mb-2 flex items-center justify-between px-1 text-[11px] font-bold tracking-[0.14em] text-white/70 uppercase">
        Tutorial
        <span className="text-white tabular-nums">
          {Math.min(doneCount, steps.length)}/{steps.length}
        </span>
      </h2>
      <ol className="flex flex-col gap-1">
        {steps.map((step, index) => {
          const done = index < doneCount;
          const active = index === current && !currentDone;
          return (
            <li
              key={step.label}
              className={`flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm font-semibold ${active ? 'bg-white/15 text-white' : ''} ${done ? 'text-white/85' : ''} ${!done && !active ? 'text-white/45' : ''}`}
            >
              {done ? (
                <span
                  // Pops in when the step is checked off.
                  className="flex h-5 w-5 shrink-0 animate-pop items-center justify-center rounded-full bg-emerald-400 text-ink"
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={3.5} />
                </span>
              ) : (
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] tabular-nums ring-1 ${active ? 'bg-accent text-ink ring-accent' : 'ring-white/30'}`}
                >
                  {index + 1}
                </span>
              )}
              {step.label}
            </li>
          );
        })}
      </ol>
    </section>
  );
};
