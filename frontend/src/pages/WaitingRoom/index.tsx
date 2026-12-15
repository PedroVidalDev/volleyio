import { Team } from '@volleyio/shared';
import { useParams } from 'react-router';

import { Button } from '@/components/Button';
import { ErrorBanner } from '@/components/ErrorBanner';

import { TeamColumn } from './components/TeamColumn';
import { useWaitingRoom } from './hooks/useWaitingRoom';

/** Private room lobby: access code to share, 4v4 slots, team switching and the host's start button. */
export const WaitingRoom = () => {
  const { code = '' } = useParams();
  const { view, error, copied, copyCode, switchTeam, start, leave } = useWaitingRoom(code);

  return (
    <main className="sky-background flex h-full items-center justify-center overflow-y-auto p-6">
      <section className="flex w-full max-w-4xl flex-col gap-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-widest text-ink/60 uppercase">Código da sala</p>
            <div className="flex items-center gap-3">
              <h1 className="cartoon-title text-6xl tracking-[0.2em] tabular-nums">{code}</h1>
              <Button variant="secondary" onClick={copyCode}>
                {copied ? '✓ Copiado!' : '📋 Copiar Código'}
              </Button>
            </div>
            <p className="mt-1 font-medium text-ink/70">Mande o código para seus amigos entrarem pelo lobby.</p>
          </div>
          <Button variant="ghost" onClick={leave}>
            Sair da sala
          </Button>
        </header>

        {error ? (
          <div className="cartoon-panel flex flex-col items-start gap-4 p-6">
            <ErrorBanner message={error} />
            <Button onClick={leave}>Voltar ao lobby</Button>
          </div>
        ) : !view ? (
          <p className="animate-pulse text-xl font-bold text-ink">🏐 Entrando na sala…</p>
        ) : (
          <>
            <div className="grid gap-6 md:grid-cols-2">
              {[Team.A, Team.B].map((team) => (
                <TeamColumn
                  key={team}
                  team={team}
                  seats={view.teams[team]}
                  canJoin={view.localTeam !== team}
                  onJoin={switchTeam}
                />
              ))}
            </div>
            <div className="cartoon-panel flex flex-wrap items-center justify-between gap-4 p-5">
              <p className="font-semibold text-ink/70">
                {view.isHost
                  ? 'Você é o host: inicie quando todos estiverem prontos. Vagas livres viram bots.'
                  : 'Aguardando o host iniciar a partida…'}
              </p>
              {view.isHost && (
                <Button className="px-8 py-4 text-lg" onClick={start}>
                  ▶ Iniciar partida
                </Button>
              )}
            </div>
          </>
        )}
      </section>
    </main>
  );
};
