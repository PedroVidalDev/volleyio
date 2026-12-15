import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import { leaveHeldRoom } from '@/colyseus/roomSession';
import { useAudioSettingsContext } from '@/contexts/AudioSettingsContext';
import { useAuthContext } from '@/contexts/AuthContext';
import { useGameAudio } from '@/game/audio/useGameAudio';

export function useLobby() {
  const navigate = useNavigate();
  const { user, logout } = useAuthContext();
  const { settings: audioSettings, updateSettings: updateAudioSettings } = useAudioSettingsContext();
  const [profileOpen, setProfileOpen] = useState(false);
  const [soundOpen, setSoundOpen] = useState(false);
  useGameAudio(audioSettings, true);

  // Back in the lobby: any private room still held (waiting room or match) is left.
  useEffect(() => leaveHeldRoom(), []);

  return {
    user,
    logout,
    profileOpen,
    openProfile: () => setProfileOpen(true),
    closeProfile: () => setProfileOpen(false),
    soundOpen,
    openSound: () => setSoundOpen(true),
    closeSound: () => setSoundOpen(false),
    audioSettings,
    updateAudioSettings,
    startTraining: () => navigate('/training'),
  };
}
