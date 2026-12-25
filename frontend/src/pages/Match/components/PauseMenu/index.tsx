import { Keyboard, LogOut, Play, RefreshCcw, RotateCcw, SkipForward, Volume2 } from 'lucide-react';

import { AudioSettingsPanel } from '@/components/AudioSettingsPanel';
import { Button } from '@/components/Button';
import { ControlsList } from '@/components/ControlsList';

import { STAKES_COPY } from '../../consts';
import { PAUSE_COPY } from './consts';
import type { PauseMenuProps } from './types';

export const PauseMenu = ({
  mode,
  stakes,
  firstTime,
  onResume,
  onResetPoint,
  onRestart,
  onSkipTutorialStep,
  onExit,
  audioSettings,
  onAudioChange,
}: PauseMenuProps) => {
  const copy = PAUSE_COPY[mode];
  const stakesCopy = stakes === 'ranked' || stakes === 'friendly' ? STAKES_COPY[stakes] : undefined;
  return (
    <div className="absolute inset-0 flex animate-fade items-center justify-center bg-ink/40 p-6 backdrop-blur-[3px]">
      <div className="card-panel grid max-h-full w-full max-w-4xl animate-pop gap-8 overflow-y-auto p-7 md:grid-cols-[1fr_1.15fr]">
        <div className="flex flex-col gap-3">
          <p className="eyebrow">{firstTime ? 'Pronto?' : 'Menu'}</p>
          <h2 className="-mt-2 font-display text-4xl font-bold text-ink">{firstTime ? copy.title : 'Pausado'}</h2>
          <p className="text-sm text-ink-muted">{firstTime ? copy.intro : copy.paused}</p>
          {stakesCopy && (
            <p className="flex gap-2 rounded-xl bg-ink/5 px-3 py-2 text-sm leading-snug font-medium text-ink">
              <stakesCopy.icon className="mt-0.5 h-4 w-4 shrink-0 text-team-a-deep" />
              {stakesCopy.note}
            </p>
          )}
          <Button size="lg" className="mt-2" onClick={onResume}>
            <Play className="fill-current" /> {firstTime ? 'Jogar' : 'Continuar'}
          </Button>
          {!firstTime && mode === 'training' && (
            <>
              <Button variant="secondary" onClick={onResetPoint}>
                <RotateCcw /> Resetar ponto
              </Button>
              <Button variant="secondary" onClick={onRestart}>
                <RefreshCcw /> Reiniciar partida
              </Button>
            </>
          )}
          {!firstTime && mode === 'tutorial' && (
            <Button variant="secondary" onClick={onSkipTutorialStep}>
              <SkipForward /> Pular este passo
            </Button>
          )}
          <Button variant="ghost" className="mt-auto" onClick={onExit}>
            <LogOut /> {copy.exit}
          </Button>
        </div>
        <div className="flex flex-col gap-6 md:border-l md:border-ink/8 md:pl-8">
          <section>
            <h3 className="eyebrow mb-3 flex items-center gap-2">
              <Keyboard className="h-4 w-4" /> Controles
            </h3>
            <ControlsList withTips />
          </section>
          <section>
            <h3 className="eyebrow mb-3 flex items-center gap-2">
              <Volume2 className="h-4 w-4" /> Som
            </h3>
            <AudioSettingsPanel settings={audioSettings} onChange={onAudioChange} />
          </section>
        </div>
      </div>
    </div>
  );
};
