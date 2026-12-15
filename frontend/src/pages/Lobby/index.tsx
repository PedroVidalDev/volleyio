import { lazy, Suspense } from 'react';

import { AudioSettingsPanel } from '@/components/AudioSettingsPanel';
import { Button } from '@/components/Button';
import { Modal } from '@/components/Modal';
import { ProfileModal } from '@/components/ProfileModal';

import { PrivateRoomPanel } from './components/PrivateRoomPanel';
import { useLobby } from './hooks/useLobby';

/** The live 3D background pulls in three.js, so it loads after the menus are already usable. */
const LobbyBackground = lazy(() =>
  import('./components/LobbyBackground').then((module) => ({ default: module.LobbyBackground })),
);

export const Lobby = () => {
  const {
    user,
    logout,
    profileOpen,
    openProfile,
    closeProfile,
    soundOpen,
    openSound,
    closeSound,
    audioSettings,
    updateAudioSettings,
    startTraining,
  } = useLobby();

  return (
    <main className="sky-background relative flex h-full items-center overflow-y-auto p-6 md:pl-16">
      <Suspense fallback={null}>
        <LobbyBackground />
      </Suspense>
      <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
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
        <Button variant="secondary" onClick={openSound} title="Som" aria-label="Som">
          {audioSettings.muted ? '🔇' : '🔊'}
        </Button>
        <Button variant="secondary" onClick={logout}>
          Sair
        </Button>
      </div>

      <section className="relative z-10 flex w-full max-w-md flex-col gap-5">
        <div>
          <h1 className="cartoon-title text-7xl tracking-tight">
            Volley<span className="text-accent">IO</span> 🏐
          </h1>
          <p className="mt-4 max-w-md rounded-2xl bg-cream/85 px-4 py-2 text-lg font-medium text-ink">
            Vôlei 4x4 frenético em 3D. Mire, corra, salte e corte — a bola vai exatamente para onde você mira.
          </p>
        </div>
        <div className="cartoon-panel flex flex-col gap-3 p-5">
          <Button className="py-4 text-lg" onClick={startTraining}>
            🏐 Treino com Bots
          </Button>
          <p className="text-sm font-medium text-ink/60">Você + 3 bots aliados contra 4 bots. Partida até 15 pontos.</p>
        </div>
        <PrivateRoomPanel />
      </section>
      {profileOpen && <ProfileModal onClose={closeProfile} />}
      {soundOpen && (
        <Modal title="Som" onClose={closeSound}>
          <AudioSettingsPanel settings={audioSettings} onChange={updateAudioSettings} />
        </Modal>
      )}
    </main>
  );
};
