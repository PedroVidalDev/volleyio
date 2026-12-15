import { useCallback, useEffect, useMemo, useState } from 'react';

import { login as loginRequest } from '@/services/auth';
import type { Session, User } from '@/services/types';
import { getMe, register as registerRequest, updateMe, type ProfileUpdate, type RegisterData } from '@/services/user';
import { getToken, removeToken, saveToken } from '@/storage/authToken';

import { AuthContext } from '.';
import type { AuthContextValue, AuthProviderProps } from './types';

/** Holds the logged user; validates a stored token on startup and keeps the token in storage. */
export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(() => getToken() !== null);

  useEffect(() => {
    if (!getToken()) return;
    let cancelled = false;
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
    setUser(session.user);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      login: async (email, password) => applySession(await loginRequest(email, password)),
      register: async (data: RegisterData) => applySession(await registerRequest(data)),
      updateProfile: async (data: ProfileUpdate) => applySession(await updateMe(data)),
      logout: () => {
        removeToken();
        setUser(null);
      },
    }),
    [user, loading, applySession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
