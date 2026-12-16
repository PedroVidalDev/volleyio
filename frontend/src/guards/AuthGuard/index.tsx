import { Navigate } from 'react-router';

import { useAuthContext } from '@/contexts/AuthContext';

import type { AuthGuardProps } from './types';

/** Renders its children only for a logged user; otherwise redirects to /login. */
export const AuthGuard = ({ children }: AuthGuardProps) => {
  const { user, loading } = useAuthContext();
  if (loading) return <div className="arena-background h-full" />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
};
