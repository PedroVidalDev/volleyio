import type { ReactNode } from 'react';

import type { Guest, User } from '@/services/types';
import type { ProfileUpdate, RegisterData } from '@/services/user';

export interface AuthContextValue {
  /** The logged account; null for guests. */
  user: User | null;
  /** The guest playing without an account (no rank, friends or private rooms); null for accounts. */
  guest: Guest | null;
  /** True while a stored token is being validated on startup. */
  loading: boolean;
  login(email: string, password: string): Promise<void>;
  loginAsGuest(name: string): Promise<void>;
  register(data: RegisterData): Promise<void>;
  updateProfile(data: ProfileUpdate): Promise<void>;
  /** Reloads the logged user (e.g. their rank after a match); keeps the current one on failure. */
  refreshUser(): Promise<void>;
  logout(): void;
}

export interface AuthProviderProps {
  children: ReactNode;
}
