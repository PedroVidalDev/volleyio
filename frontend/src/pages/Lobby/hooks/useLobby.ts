import { DEFAULT_TEAM_SIZE, type TeamSize } from '@volleyio/shared';
import { useEffect, useState } from 'react';
import { useMatch, useNavigate } from 'react-router';

import { leaveHeldRoom } from '@/colyseus/roomSession';
import { clearDestination, connectSocial, disconnectSocial } from '@/colyseus/social';
import { useSocialStore } from '@/colyseus/socialStore';
import { useAudioSettingsContext } from '@/contexts/AudioSettingsContext';
import { useAuthContext } from '@/contexts/AuthContext';
import { useTutorialContext } from '@/contexts/TutorialContext';
import { useAudioBlocked } from '@/game/audio/useAudioBlocked';
import { useGameAudio } from '@/game/audio/useGameAudio';
import { AUTO_START_STATE } from '@/utils/matchStart';

import { DESTINATION_TTL_MS } from '../consts';
import { destinationPath } from '../helpers';
import type { LobbyStep } from '../types';

export function useLobby() {
  const navigate = useNavigate();
  const { user, guest, logout, refreshUser } = useAuthContext();
  const { settings: audioSettings, updateSettings: updateAudioSettings } = useAudioSettingsContext();
  // Open by itself on the first lobby visit in this browser, account or guest.
  const tutorial = useTutorialContext();
  const [profileOpen, setProfileOpen] = useState(false);
  const [soundOpen, setSoundOpen] = useState(false);
  const [teamSize, setTeamSize] = useState<TeamSize>(DEFAULT_TEAM_SIZE);
  const [trainingOpen, setTrainingOpen] = useState(false);
  // A private room is a step of the lobby card, kept in the URL so friends and parties can be sent to it.
  const roomCode = useMatch('/room/:code')?.params.code;
  const step: LobbyStep = roomCode ? 'room' : trainingOpen ? 'training' : 'modes';
  const destination = useSocialStore((state) => state.destination);
  useGameAudio(audioSettings, true);
  // Browsers keep audio off until the first click or key press on the page: say so in the header.
  const audioBlocked = useAudioBlocked() && !audioSettings.muted;

  // Outside a room (lobby opened, "Voltar" or the browser back button): a private room still held is left.
  useEffect(() => {
    if (!roomCode) leaveHeldRoom();
  }, [roomCode]);
  // Friends presence, parties and quick match: the connection then stays open until logout.
  useEffect(() => connectSocial(), []);
  // Back from a quick match (or one left mid-way): show the rank it is worth now.
  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  // A quick match was found, or the party leader opened a private room: go there together.
  useEffect(() => {
    if (!destination) return;
    clearDestination();
    if (Date.now() - destination.at <= DESTINATION_TTL_MS) navigate(destinationPath(destination));
  }, [destination, navigate]);

  const endSession = () => {
    disconnectSocial();
    logout();
  };

  return {
    user,
    guest,
    logout: endSession,
    /** Guest: leaves the guest session for the sign-up page. */
    createAccount: () => {
      endSession();
      navigate('/register');
    },
    profileOpen,
    openProfile: () => setProfileOpen(true),
    closeProfile: () => setProfileOpen(false),
    soundOpen,
    openSound: () => setSoundOpen(true),
    closeSound: () => setSoundOpen(false),
    audioSettings,
    audioBlocked,
    updateAudioSettings,
    teamSize,
    setTeamSize,
    step,
    roomCode,
    openTraining: () => setTrainingOpen(true),
    closeTraining: () => setTrainingOpen(false),
    tutorialOpen: tutorial.open,
    openTutorial: tutorial.openTutorial,
    closeTutorial: tutorial.closeTutorial,
    /** Last lesson of the tutorial: straight to the training setup (not offered inside a private room). */
    practiceAfterTutorial: roomCode
      ? undefined
      : () => {
          tutorial.closeTutorial();
          setTrainingOpen(true);
        },
    startTraining: () => navigate(`/training?size=${teamSize}`, { state: AUTO_START_STATE }),
    closeRoom: () => navigate('/', { replace: true }),
  };
}
