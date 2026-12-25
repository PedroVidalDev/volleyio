import type { TeamSize } from '@volleyio/shared';
import { Bot, LogOut, Sparkles, UserRoundPlus, Volume2, VolumeX } from 'lucide-react';
import { lazy, Suspense } from 'react';

import { AudioSettingsPanel } from '@/components/AudioSettingsPanel';
import { Button } from '@/components/Button';
import { Logo } from '@/components/Logo';
import { Modal } from '@/components/Modal';
import { ProfileModal } from '@/components/ProfileModal';
import { SegmentedControl } from '@/components/SegmentedControl';
import { TEAM_SIZE_OPTIONS } from '@/utils/teamSize';

import { GuestPanel } from './components/GuestPanel';
import { ModeButton } from './components/ModeButton';
import { PlayerChip } from './components/PlayerChip';
import { PrivateRoomPanel } from './components/PrivateRoomPanel';
import { QuickMatchPanel } from './components/QuickMatchPanel';
import { RankChip } from './components/RankChip';
import { RoomPanel } from './components/RoomPanel';
import { SocialPanel } from './components/SocialPanel';
import { SocialToasts } from './components/SocialToasts';
import { TrainingPanel } from './components/TrainingPanel';
import { TutorialButton } from './components/TutorialButton';
import { TutorialInvite } from './components/TutorialInvite';
import { BACKGROUND_FRAME_SHIFT } from './consts';
import { trainingSubtitle } from './helpers';
import { useLobby } from './hooks/useLobby';

/** The live 3D background pulls in three.js, so it loads after the menus are already usable. */
const ShowcaseView = lazy(() =>
  import('@/game/showcase/ShowcaseView').then((module) => ({ default: module.ShowcaseView })),
);

export const Lobby = () => {
  const {
    user,
    guest,
    logout,
    createAccount,
    profileOpen,
    openProfile,
    closeProfile,
    soundOpen,
    openSound,
    closeSound,
    audioSettings,
    audioBlocked,
    updateAudioSettings,
    teamSize,
    setTeamSize,
    step,
    roomCode,
    openTraining,
    closeTraining,
    startTraining,
    closeRoom,
    tutorialInviteOpen,
    dismissTutorialInvite,
    startTutorial,
  } = useLobby();

  return (
    <main className="arena-background relative flex h-full gap-6 overflow-y-auto p-6 md:pl-16">
      <Suspense fallback={null}>
        <ShowcaseView frameShift={BACKGROUND_FRAME_SHIFT} className="absolute inset-0" />
      </Suspense>
      {/* Soft shade behind the menu column so the cards read well over the live court. */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-full max-w-2xl bg-linear-to-r from-ink/30 via-ink/10 to-transparent" />

      <header className="absolute top-4 right-4 z-20 flex animate-fade items-center gap-2">
        {audioBlocked && (
          // Any click or key press unlocks the audio, this hint included.
          <p className="card-panel hidden animate-pop items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-ink md:flex">
            <VolumeX className="h-4 w-4 text-team-a-deep" />
            Clique em qualquer lugar para ligar o som
          </p>
        )}
        {user && <RankChip points={user.rankPoints} />}
        <PlayerChip name={user?.name ?? guest?.name ?? ''} guest={guest !== null} onEditProfile={openProfile} />
        <Button variant="secondary" size="icon" onClick={openSound} title="Som" aria-label="Som">
          {audioSettings.muted ? <VolumeX /> : <Volume2 />}
        </Button>
        <Button variant="secondary" size="icon" onClick={logout} title="Sair" aria-label="Sair">
          <LogOut />
        </Button>
      </header>

      <section
        className={`relative z-10 my-auto flex w-full flex-col gap-5 transition-[max-width] duration-300 ${step === 'room' ? 'max-w-xl' : 'max-w-md'}`}
      >
        {/* On short windows (small laptops) the header shrinks so the card and its buttons fit. */}
        <div className="animate-rise">
          <Logo className="text-7xl [@media(max-height:760px)]:text-5xl" />
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-1.5 text-sm font-semibold text-ink shadow-sm backdrop-blur [@media(max-height:760px)]:hidden">
            <Sparkles className="h-4 w-4 text-accent-deep" />
            Vôlei arcade em 3D · mire, salte e corte
          </p>
        </div>

        {/* One card, three steps: the modes, then training or a private room in its place (with "Voltar"). */}
        <div key={step} className="card-panel flex animate-rise flex-col gap-4 p-5 [animation-delay:90ms]">
          {step === 'modes' && (
            <>
              <div className="flex items-center justify-between gap-4">
                <span className="eyebrow">Formato</span>
                <SegmentedControl<TeamSize>
                  label="Formato da partida"
                  options={TEAM_SIZE_OPTIONS}
                  value={teamSize}
                  onChange={setTeamSize}
                  className="w-56"
                />
              </div>
              <QuickMatchPanel teamSize={teamSize} />
              <ModeButton
                tone="tertiary"
                icon={Bot}
                title="Treino com Bots"
                subtitle={trainingSubtitle(teamSize)}
                onClick={openTraining}
              />
              <PrivateRoomPanel teamSize={teamSize} />
              <TutorialButton onClick={startTutorial} />
              {guest && (
                // Friends and the ranked ladder need an account.
                <div className="flex items-center gap-3 rounded-2xl bg-ink/5 py-2.5 pr-2.5 pl-4">
                  <UserRoundPlus className="h-5 w-5 shrink-0 text-team-a-deep" />
                  <p className="flex-1 text-sm leading-snug text-ink-muted">
                    Lista de amigos e elo com PDL são para quem tem conta.
                  </p>
                  <Button variant="secondary" size="sm" onClick={createAccount}>
                    Criar conta
                  </Button>
                </div>
              )}
            </>
          )}
          {step === 'training' && (
            <TrainingPanel
              teamSize={teamSize}
              onTeamSizeChange={setTeamSize}
              onBack={closeTraining}
              onPlay={startTraining}
            />
          )}
          {roomCode && <RoomPanel key={roomCode} code={roomCode} onBack={closeRoom} />}
        </div>
      </section>

      {/* Friends and the party need room on the side: shown on desktop widths, where the game is played. */}
      <div className="relative z-10 ml-auto hidden self-stretch pt-14 lg:flex">
        {guest ? <GuestPanel /> : <SocialPanel />}
      </div>
      <SocialToasts />

      {profileOpen && user && <ProfileModal onClose={closeProfile} />}
      {tutorialInviteOpen && (
        // Inside a private room the invitation only points to the lobby menu: starting would leave the room.
        <TutorialInvite onClose={dismissTutorialInvite} onStart={roomCode ? undefined : startTutorial} />
      )}
      {soundOpen && (
        <Modal title="Som" onClose={closeSound} placement="top-right">
          <AudioSettingsPanel settings={audioSettings} onChange={updateAudioSettings} />
        </Modal>
      )}
    </main>
  );
};
