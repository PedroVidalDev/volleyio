import { Button } from '@/components/Button';
import { ControlsList } from '@/components/ControlsList';

import { useLobby } from './hooks/useLobby';

export const Lobby = () => {
  const { name, changeName, startTraining, maxNameLength } = useLobby();

  return (
    <main className="sky-background flex h-full items-center justify-center p-6">
      <section className="grid w-full max-w-4xl gap-8 md:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col justify-center gap-6">
          <div>
            <h1 className="cartoon-title text-7xl tracking-tight">
              Volley<span className="text-accent">IO</span> 🏐
            </h1>
            <p className="mt-4 max-w-md text-lg font-medium text-ink">
              Vôlei 4x4 frenético em 3D. Mire, corra, salte e corte — a bola vai exatamente para onde você mira.
            </p>
          </div>
          <form
            className="cartoon-panel flex flex-col gap-3 p-5"
            onSubmit={(event) => {
              event.preventDefault();
              startTraining();
            }}
          >
            <label className="text-xs font-bold tracking-widest text-ink/60 uppercase" htmlFor="player-name">
              Seu nome
            </label>
            <input
              id="player-name"
              className="rounded-xl border-[3px] border-ink bg-white px-4 py-3 text-lg font-semibold text-ink outline-none placeholder:text-ink/35 focus:border-team-a"
              placeholder="Você"
              value={name}
              maxLength={maxNameLength}
              onChange={(event) => changeName(event.target.value)}
            />
            <Button type="submit" className="mt-2 py-4 text-lg">
              🏐 Treino com Bots
            </Button>
            <p className="text-sm font-medium text-ink/60">
              Você + 3 bots aliados contra 4 bots. Partida até 15 pontos.
            </p>
          </form>
        </div>
        <aside className="cartoon-panel self-center p-5">
          <h2 className="mb-3 text-xs font-bold tracking-widest text-ink/60 uppercase">Controles</h2>
          <ControlsList />
        </aside>
      </section>
    </main>
  );
};
