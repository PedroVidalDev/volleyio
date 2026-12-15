import { DEFAULT_TEAM_SIZE, type TeamSize } from '@volleyio/shared';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import { leaveHeldRoom } from '@/colyseus/roomSession';
import { clearDestination, connectSocial, disconnectSocial } from '@/colyseus/social';
import { useSocialStore } from '@/colyseus/socialStore';
import { useAudioSettingsContext } from '@/contexts/AudioSettingsContext';
import { useAuthContext } from '@/contexts/AuthContext';
import { useGameAudio } from '@/game/audio/useGameAudio';

import { DESTINATION_TTL_MS } from '../consts';
import { destinationPath } from '../helpers';

export function useLobby() {
  const navigate = useNavigate();
  const { user, logout } = useAuthContext();
  const { settings: audioSettings, updateSettings: updateAudioSettings } = useAudioSettingsContext();
  const [profileOpen, setProfileOpen] = useState(false);
  const [soundOpen, setSoundOpen] = useState(false);
  const [teamSize, setTeamSize] = useState<TeamSize>(DEFAULT_TEAM_SIZE);
  const destination = useSocialStore((state) => state.destination);
  useGameAudio(audioSettings, true);

  // Back in the lobby: any private room still held (waiting room or match) is left.
  useEffect(() => leaveHeldRoom(), []);
  // Friends presence, parties and quick match: the connection then stays open until logout.
  useEffect(() => connectSocial(), []);

  // A quick match was found, or the party leader opened a private room: go there together.
  useEffect(() => {
    if (!destination) return;
    clearDestination();
    if (Date.now() - destination.at <= DESTINATION_TTL_MS) navigate(destinationPath(destination));
  }, [destination, navigate]);

  return {
    user,
    logout: () => {
      disconnectSocial();
      logout();
    },
    profileOpen,
    openProfile: () => setProfileOpen(true),
    closeProfile: () => setProfileOpen(false),
    soundOpen,
    openSound: () => setSoundOpen(true),
    closeSound: () => setSoundOpen(false),
    audioSettings,
    updateAudioSettings,
    teamSize,
    setTeamSize,
    startTraining: () => navigate(`/training?size=${teamSize}`),
  };
}
