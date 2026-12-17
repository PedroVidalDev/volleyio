import { Navigate } from 'react-router';

import { useAuthContext } from '@/contexts/AuthContext';

import type { AuthGuardProps } from './types';

/** Renders its children only for a logged account or guest; otherwise redirects to /login. */
export const AuthGuard = ({ children }: AuthGuardProps) => {
  const { user, guest, loading } = useAuthContext();
  if (loading) return <div className="arena-background h-full" />;
  if (!user && !guest) return <Navigate to="/login" replace />;
  return children;
};
