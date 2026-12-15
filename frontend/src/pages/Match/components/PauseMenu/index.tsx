import { Button } from '@/components/Button';
import { ControlsList } from '@/components/ControlsList';

import type { PauseMenuProps } from './types';

export const PauseMenu = ({ firstTime, onResume, onResetPoint, onRestart, onExit }: PauseMenuProps) => (
  <div className="absolute inset-0 flex items-center justify-center bg-slate-950/55 p-6 backdrop-blur-sm">
    <div className="grid w-full max-w-3xl gap-6 rounded-3xl bg-slate-900/85 p-6 ring-1 ring-white/10 md:grid-cols-[1fr_1.2fr]">
      <div className="flex flex-col gap-3">
        <h2 className="text-3xl font-black">{firstTime ? 'Treino com Bots' : 'Pausado'}</h2>
        <p className="text-sm text-white/60">
          {firstTime
            ? 'Você + 3 bots (Azul) contra 4 bots (Laranja). Clique em jogar para capturar o mouse.'
            : 'O treino fica congelado enquanto o menu estiver aberto.'}
        </p>
        <Button className="mt-2 py-4 text-base" onClick={onResume}>
          {firstTime ? '▶ Jogar' : '▶ Continuar'}
        </Button>
        {!firstTime && (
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
          Sair para o lobby
        </Button>
      </div>
      <div>
        <h3 className="mb-3 text-xs font-semibold tracking-widest text-white/60 uppercase">Controles</h3>
        <ControlsList />
      </div>
    </div>
  </div>
);
