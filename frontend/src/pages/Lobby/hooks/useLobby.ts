import { useState } from 'react';
import { useNavigate } from 'react-router';

import { useAuthContext } from '@/contexts/AuthContext';

export function useLobby() {
  const navigate = useNavigate();
  const { user, logout } = useAuthContext();
  const [profileOpen, setProfileOpen] = useState(false);

  return {
    user,
    logout,
    profileOpen,
    openProfile: () => setProfileOpen(true),
    closeProfile: () => setProfileOpen(false),
    startTraining: () => navigate('/training'),
  };
}
