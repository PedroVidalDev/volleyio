import { Button } from '@/components/Button';
import { ControlsList } from '@/components/ControlsList';

import { useLobby } from './hooks/useLobby';

export const Lobby = () => {
  const { name, changeName, startTraining, maxNameLength } = useLobby();

  return (
    <main className="flex h-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,#1f5fd6_0%,#0b1220_55%),radial-gradient(circle_at_80%_90%,#ff7a1a55_0%,transparent_45%)] p-6">
      <section className="grid w-full max-w-4xl gap-8 md:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col justify-center gap-6">
          <div>
            <h1 className="text-6xl font-black tracking-tight">
              Volley<span className="text-accent">IO</span>
            </h1>
            <p className="mt-3 max-w-md text-lg text-white/70">
              Vôlei 4x4 frenético em 3D. Mire, corra, salte e corte — a bola vai exatamente para onde você mira.
            </p>
          </div>
          <form
            className="flex flex-col gap-3 rounded-2xl bg-black/30 p-5 ring-1 ring-white/10 backdrop-blur"
            onSubmit={(event) => {
              event.preventDefault();
              startTraining();
            }}
          >
            <label className="text-xs font-semibold tracking-widest text-white/60 uppercase" htmlFor="player-name">
              Seu nome
            </label>
            <input
              id="player-name"
              className="rounded-xl bg-white/10 px-4 py-3 text-white ring-1 ring-white/15 outline-none placeholder:text-white/40 focus:ring-accent"
              placeholder="Você"
              value={name}
              maxLength={maxNameLength}
              onChange={(event) => changeName(event.target.value)}
            />
            <Button type="submit" className="mt-2 py-4 text-base">
              🏐 Treino com Bots
            </Button>
            <p className="text-xs text-white/50">Você + 3 bots aliados contra 4 bots. Partida até 15 pontos.</p>
          </form>
        </div>
        <aside className="rounded-2xl bg-black/30 p-5 ring-1 ring-white/10 backdrop-blur">
          <h2 className="mb-3 text-xs font-semibold tracking-widest text-white/60 uppercase">Controles</h2>
          <ControlsList />
        </aside>
      </section>
    </main>
  );
};
