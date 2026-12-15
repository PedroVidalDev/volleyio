import { Keyboard, LogOut, Play, RefreshCcw, RotateCcw, Volume2 } from 'lucide-react';

import { AudioSettingsPanel } from '@/components/AudioSettingsPanel';
import { Button } from '@/components/Button';

import { ControlsList } from './components/ControlsList';
import { PAUSE_COPY } from './consts';
import type { PauseMenuProps } from './types';

export const PauseMenu = ({
  mode,
  firstTime,
  onResume,
  onResetPoint,
  onRestart,
  onExit,
  audioSettings,
  onAudioChange,
}: PauseMenuProps) => {
  const copy = PAUSE_COPY[mode];
  return (
    <div className="absolute inset-0 flex animate-fade items-center justify-center bg-ink/30 p-6 backdrop-blur-[3px]">
      <div className="glass-panel grid w-full max-w-3xl animate-pop gap-8 p-7 md:grid-cols-[1fr_1.15fr]">
        <div className="flex flex-col gap-3">
          <p className="eyebrow">{firstTime ? 'Pronto?' : 'Menu'}</p>
          <h2 className="-mt-2 font-display text-4xl font-bold text-ink">{firstTime ? copy.title : 'Pausado'}</h2>
          <p className="text-sm text-ink-muted">{firstTime ? copy.intro : copy.paused}</p>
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
          <Button variant="ghost" className="mt-auto" onClick={onExit}>
            <LogOut /> {copy.exit}
          </Button>
        </div>
        <div className="flex flex-col gap-6 md:border-l md:border-ink/8 md:pl-8">
          <section>
            <h3 className="eyebrow mb-3 flex items-center gap-2">
              <Keyboard className="h-4 w-4" /> Controles
            </h3>
            <ControlsList />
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
