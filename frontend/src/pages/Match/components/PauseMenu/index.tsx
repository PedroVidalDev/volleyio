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
    <div className="absolute inset-0 flex items-center justify-center bg-sky/45 p-6">
      <div className="cartoon-panel grid w-full max-w-3xl gap-6 p-6 md:grid-cols-[1fr_1.2fr]">
        <div className="flex flex-col gap-3">
          <h2 className="cartoon-title text-4xl">{firstTime ? copy.title : 'Pausado'}</h2>
          <p className="text-sm font-medium text-ink/70">{firstTime ? copy.intro : copy.paused}</p>
          <Button className="mt-2 py-4 text-lg" onClick={onResume}>
            {firstTime ? '▶ Jogar' : '▶ Continuar'}
          </Button>
          {!firstTime && mode === 'training' && (
            <>
              <Button variant="secondary" onClick={onResetPoint}>
                ↺ Resetar ponto
              </Button>
              <Button variant="secondary" onClick={onRestart}>
                ⟲ Reiniciar partida
              </Button>
            </>
          )}
          <Button variant="ghost" onClick={onExit}>
            {copy.exit}
          </Button>
        </div>
        <div>
          <h3 className="mb-3 text-xs font-bold tracking-widest text-ink/60 uppercase">Controles</h3>
          <ControlsList />
          <h3 className="mt-5 mb-3 text-xs font-bold tracking-widest text-ink/60 uppercase">Som</h3>
          <AudioSettingsPanel settings={audioSettings} onChange={onAudioChange} />
        </div>
      </div>
    </div>
  );
};
