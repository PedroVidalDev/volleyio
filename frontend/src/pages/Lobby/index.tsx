import { Button } from '@/components/Button';
import { ControlsList } from '@/components/ControlsList';
import { ProfileModal } from '@/components/ProfileModal';

import { PrivateRoomPanel } from './components/PrivateRoomPanel';
import { useLobby } from './hooks/useLobby';

export const Lobby = () => {
  const { user, logout, profileOpen, openProfile, closeProfile, startTraining } = useLobby();

  return (
    <main className="sky-background relative flex h-full items-center justify-center p-6">
      <div className="absolute top-4 right-4 flex items-center gap-2">
        <button
          type="button"
          onClick={openProfile}
          className="cartoon-panel flex cursor-pointer items-center gap-3 px-4 py-2 transition hover:-translate-y-0.5"
          title="Editar perfil"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-ink bg-team-a text-lg font-bold text-white">
            {user?.name.charAt(0).toUpperCase()}
          </span>
          <span className="text-left leading-tight">
            <span className="block font-bold text-ink">{user?.name}</span>
            <span className="block text-xs font-medium text-ink/60">Editar perfil</span>
          </span>
        </button>
        <Button variant="secondary" onClick={logout}>
          Sair
        </Button>
      </div>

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
          <div className="cartoon-panel flex flex-col gap-3 p-5">
            <Button className="py-4 text-lg" onClick={startTraining}>
              🏐 Treino com Bots
            </Button>
            <p className="text-sm font-medium text-ink/60">
              Você + 3 bots aliados contra 4 bots. Partida até 15 pontos.
            </p>
          </div>
          <PrivateRoomPanel />
        </div>
        <aside className="cartoon-panel self-center p-5">
          <h2 className="mb-3 text-xs font-bold tracking-widest text-ink/60 uppercase">Controles</h2>
          <ControlsList />
        </aside>
      </section>
      {profileOpen && <ProfileModal onClose={closeProfile} />}
    </main>
  );
};
