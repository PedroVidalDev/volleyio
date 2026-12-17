import { useCallback, useEffect, useMemo, useState } from 'react';

import { loginAsGuest as guestRequest, login as loginRequest } from '@/services/auth';
import type { Guest, GuestSession, Session, User } from '@/services/types';
import { getMe, register as registerRequest, updateMe, type ProfileUpdate, type RegisterData } from '@/services/user';
import { decodeGuest, getToken, removeToken, saveToken } from '@/storage/authToken';

import { AuthContext } from '.';
import type { AuthContextValue, AuthProviderProps } from './types';

/** A stored guest token still valid: the guest plays on without asking the server (rooms verify it). */
function storedGuest(): Guest | null {
  const token = getToken();
  return token ? decodeGuest(token) : null;
}

/**
 * Holds the logged account or guest; validates a stored account token on startup and keeps the
 * token in storage.
 */
export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [guest, setGuest] = useState<Guest | null>(storedGuest);
  const [loading, setLoading] = useState(() => getToken() !== null && storedGuest() === null);

  useEffect(() => {
    if (!getToken() || storedGuest()) return;
    let cancelled = false;
    // An expired guest token fails here too, and is dropped like any invalid session.
    getMe()
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch(() => removeToken())
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const applySession = useCallback((session: Session) => {
    saveToken(session.token);
    setGuest(null);
    setUser(session.user);
  }, []);

  const applyGuestSession = useCallback((session: GuestSession) => {
    saveToken(session.token);
    setUser(null);
    setGuest(session.guest);
  }, []);

  // Stable on purpose: pages call it from effects, and a new user must not trigger another reload.
  const refreshUser = useCallback(async () => {
    if (storedGuest()) return; // no account to reload
    try {
      setUser(await getMe());
    } catch {
      // Offline or the server restarting: the rank shown just stays as it was.
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      guest,
      loading,
      login: async (email, password) => applySession(await loginRequest(email, password)),
      loginAsGuest: async (name) => applyGuestSession(await guestRequest(name)),
      register: async (data: RegisterData) => applySession(await registerRequest(data)),
      updateProfile: async (data: ProfileUpdate) => applySession(await updateMe(data)),
      refreshUser,
      logout: () => {
        removeToken();
        setUser(null);
        setGuest(null);
      },
    }),
    [user, guest, loading, applySession, applyGuestSession, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
