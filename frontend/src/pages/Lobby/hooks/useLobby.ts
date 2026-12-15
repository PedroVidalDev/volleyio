import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import { leaveHeldRoom } from '@/colyseus/roomSession';
import { useAuthContext } from '@/contexts/AuthContext';

export function useLobby() {
  const navigate = useNavigate();
  const { user, logout } = useAuthContext();
  const [profileOpen, setProfileOpen] = useState(false);

  // Back in the lobby: any private room still held (waiting room or match) is left.
  useEffect(() => leaveHeldRoom(), []);

  return {
    user,
    logout,
    profileOpen,
    openProfile: () => setProfileOpen(true),
    closeProfile: () => setProfileOpen(false),
    startTraining: () => navigate('/training'),
  };
}
