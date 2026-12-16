import { ArrowLeft } from 'lucide-react';

import { Button } from '@/components/Button';

import type { StepHeaderProps } from './types';

/** Top of a step shown in place of the modes card: "Voltar" to the modes, then the step's title. */
export const StepHeader = ({ icon: Icon, iconClassName, title, subtitle, onBack }: StepHeaderProps) => (
  <>
    <Button variant="ghost" size="sm" className="-mt-1 -ml-1.5 self-start" onClick={onBack}>
      <ArrowLeft /> Voltar
    </Button>
    <div className="flex items-center gap-4">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${iconClassName}`}>
        <Icon className="h-6 w-6" strokeWidth={2.2} />
      </span>
      <div className="min-w-0">
        <h2 className="font-display text-2xl leading-tight font-bold text-ink">{title}</h2>
        <p className="text-sm text-ink-muted">{subtitle}</p>
      </div>
    </div>
  </>
);
