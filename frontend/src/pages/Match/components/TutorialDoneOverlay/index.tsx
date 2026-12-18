import { ArrowLeft, Bot, GraduationCap } from 'lucide-react';

import { Button } from '@/components/Button';

import type { TutorialDoneOverlayProps } from './types';

/** Every tutorial step done: on to a real match, or back to the lobby. */
export const TutorialDoneOverlay = ({ onPractice, onExit }: TutorialDoneOverlayProps) => (
  <div className="absolute inset-0 flex animate-fade items-center justify-center bg-ink/35 p-6 backdrop-blur-[3px]">
    <div className="card-panel flex w-full max-w-sm animate-pop flex-col items-center gap-5 p-8 text-center">
      <span className="flex h-20 w-20 animate-float items-center justify-center rounded-3xl bg-linear-to-b from-accent-light to-accent text-ink shadow-[0_6px_0_var(--color-accent-deep)]">
        <GraduationCap className="h-10 w-10" />
      </span>
      <div>
        <h2 className="font-display text-4xl font-bold text-ink">Tutorial concluído!</h2>
        <p className="mt-2 text-sm text-ink-muted">
          Você já sabe sacar, receber, mergulhar, levantar, bloquear e cortar. Agora é jogar!
        </p>
      </div>
      <Button size="lg" className="w-full" onClick={onPractice}>
        <Bot /> Treinar com bots
      </Button>
      <Button variant="ghost" className="w-full" onClick={onExit}>
        <ArrowLeft /> Voltar ao lobby
      </Button>
    </div>
  </div>
);
