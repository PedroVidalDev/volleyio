import { Team } from '@volleyio/shared';
import { Check, Copy, Crown, LoaderCircle, LogOut, Play, Users } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { useParams } from 'react-router';

import { Button } from '@/components/Button';
import { ErrorBanner } from '@/components/ErrorBanner';
import { SegmentedControl } from '@/components/SegmentedControl';

import { TeamColumn } from './components/TeamColumn';
import { formatOptions } from './helpers';
import { useWaitingRoom } from './hooks/useWaitingRoom';

/** The live court behind the room pulls in three.js, so it loads after the room is usable. */
const ShowcaseView = lazy(() =>
  import('@/game/showcase/ShowcaseView').then((module) => ({ default: module.ShowcaseView })),
);

/** Private room lobby: access code to share, format, team slots, team switching and the host's start button. */
export const WaitingRoom = () => {
  const { code = '' } = useParams();
  const { view, error, copied, copyCode, switchTeam, start, setTeamSize, leave } = useWaitingRoom(code);

  return (
    <main className="arena-background relative flex h-full justify-center overflow-y-auto p-6">
      <Suspense fallback={null}>
        <ShowcaseView className="absolute inset-0" />
      </Suspense>
      {/* Dims the live court so the room cards stand out. */}
      <div className="pointer-events-none absolute inset-0 bg-ink/45" />
      <section className="relative z-10 my-auto flex w-full max-w-4xl flex-col gap-5">
        <header className="card-panel flex animate-rise flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-linear-to-br from-team-b-deep to-[#e11d48] text-white">
              <Users className="h-7 w-7" />
            </span>
            <div>
              <p className="eyebrow">Sala privada · código</p>
              <div className="flex items-center gap-3">
                <h1 className="font-display text-4xl font-bold tracking-[0.18em] text-ink tabular-nums">{code}</h1>
                <Button variant="secondary" onClick={copyCode} className="px-3.5 py-2 text-sm">
                  {copied ? <Check className="text-emerald-600" /> : <Copy />}
                  {copied ? 'Copiado!' : 'Copiar'}
                </Button>
              </div>
            </div>
          </div>
          <p className="max-w-56 text-sm text-ink-muted">Mande o código para seus amigos entrarem pelo lobby.</p>
          <Button variant="ghost" onClick={leave}>
            <LogOut /> Sair da sala
          </Button>
        </header>

        {error ? (
          <div className="card-panel flex animate-pop flex-col items-start gap-4 p-6">
            <ErrorBanner message={error} />
            <Button onClick={leave}>Voltar ao lobby</Button>
          </div>
        ) : !view ? (
          <p className="flex items-center gap-3 self-center font-display text-xl font-semibold text-white">
            <LoaderCircle className="h-6 w-6 animate-spin" /> Entrando na sala…
          </p>
        ) : (
          <>
            <div className="card-panel flex animate-rise flex-wrap items-center justify-between gap-3 px-5 py-3.5 [animation-delay:60ms]">
              <div>
                <p className="eyebrow">Formato</p>
                <p className="text-sm text-ink-muted">
                  {view.isHost ? 'Escolha quantos jogadores por time.' : 'Só o host pode mudar o formato.'}
                </p>
              </div>
              <SegmentedControl
                label="Formato da partida"
                options={formatOptions(view.minTeamSize)}
                value={view.teamSize}
                onChange={setTeamSize}
                disabled={!view.isHost}
                className="w-60"
              />
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              {[Team.A, Team.B].map((team) => (
                <TeamColumn
                  key={team}
                  team={team}
                  seats={view.teams[team]}
                  teamSize={view.teamSize}
                  canJoin={view.localTeam !== team}
                  onJoin={switchTeam}
                />
              ))}
            </div>
            <footer className="card-panel flex flex-wrap items-center justify-between gap-4 py-4 pr-4 pl-6">
              <p className="flex items-center gap-2 text-sm font-medium text-ink/70">
                {view.isHost ? (
                  <>
                    <Crown className="h-5 w-5 text-accent-deep" />
                    Você é o host: inicie quando todos estiverem prontos. Vagas livres viram bots.
                  </>
                ) : (
                  <>
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                    Aguardando o host iniciar a partida…
                  </>
                )}
              </p>
              {view.isHost && (
                <Button size="lg" onClick={start}>
                  <Play className="fill-current" /> Iniciar partida
                </Button>
              )}
            </footer>
          </>
        )}
      </section>
    </main>
  );
};
