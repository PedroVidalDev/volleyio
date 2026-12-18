import { CircleCheck, Lightbulb } from 'lucide-react';
import { Fragment } from 'react';

import { Kbd } from '@/components/Kbd';

import type { StepPromptProps } from './types';

/** The current step's instruction card; a check replaces it as soon as the move is done. */
export const StepPrompt = ({ copy, position, total, done, miss }: StepPromptProps) => {
  const hint = copy.hints[miss];
  return (
    <section
      aria-live="polite"
      className={`hud-panel absolute top-4 left-1/2 w-[min(34rem,calc(100%-2rem))] -translate-x-1/2 animate-pop rounded-2xl px-5 py-4 ${done ? 'ring-2 ring-emerald-300' : ''}`}
    >
      <p className="text-[11px] font-bold tracking-[0.14em] text-white/65 uppercase">
        Passo {position} de {total}
      </p>
      {done ? (
        <p className="mt-1 flex items-center gap-2 font-display text-2xl font-bold text-emerald-300">
          <CircleCheck className="h-7 w-7" /> Boa! {copy.label} concluído
        </p>
      ) : (
        <>
          <h2 className="font-display text-2xl font-bold">{copy.title}</h2>
          {copy.goal && <p className="mt-0.5 text-sm text-white/80">{copy.goal}</p>}
          <ul className="mt-3 flex flex-col gap-2">
            {copy.moves.map((move) => (
              <li key={move.text} className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="flex items-center gap-1.5">
                  {move.keys.map((key, index) => (
                    <Fragment key={key}>
                      {index > 0 && <span className="text-xs font-semibold text-white/60">+</span>}
                      <Kbd>{key}</Kbd>
                    </Fragment>
                  ))}
                </span>
                <span className="text-sm text-white/90">{move.text}</span>
              </li>
            ))}
          </ul>
          {hint && (
            <p className="mt-3 flex gap-2 rounded-xl bg-accent/20 px-3 py-2 text-sm text-accent-light ring-1 ring-accent/40">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0" />
              {hint}
            </p>
          )}
        </>
      )}
    </section>
  );
};
