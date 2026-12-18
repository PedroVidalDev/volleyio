import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';

import { AuthGuard } from '@/guards/AuthGuard';
import { AuthShell } from '@/pages/AuthShell';
import { ForgotPassword } from '@/pages/ForgotPassword';
import { Guest } from '@/pages/Guest';
import { Lobby } from '@/pages/Lobby';
import { Login } from '@/pages/Login';
import { Register } from '@/pages/Register';
import { ResetPassword } from '@/pages/ResetPassword';

/** The 3D match (three.js + R3F) is loaded on demand so the menus open instantly. */
const Match = lazy(() => import('@/pages/Match').then((module) => ({ default: module.Match })));

const matchFallback = <div className="arena-background h-full" />;

export const AppRoutes = () => (
  <Routes>
    <Route element={<AuthShell />}>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/guest" element={<Guest />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
    </Route>
    {/* The lobby stays mounted between its modes and a private room: the room replaces its card. */}
    <Route
      element={
        <AuthGuard>
          <Lobby />
        </AuthGuard>
      }
    >
      <Route path="/" element={null} />
      <Route path="/room/:code" element={null} />
    </Route>
    <Route
      path="/training"
      element={
        <AuthGuard>
          <Suspense fallback={matchFallback}>
            <Match mode="training" />
          </Suspense>
        </AuthGuard>
      }
    />
    <Route
      path="/tutorial"
      element={
        <AuthGuard>
          <Suspense fallback={matchFallback}>
            <Match mode="tutorial" />
          </Suspense>
        </AuthGuard>
      }
    />
    <Route
      path="/room/:code/play"
      element={
        <AuthGuard>
          <Suspense fallback={matchFallback}>
            <Match mode="private" />
          </Suspense>
        </AuthGuard>
      }
    />
    <Route
      path="/quick/:code"
      element={
        <AuthGuard>
          <Suspense fallback={matchFallback}>
            <Match mode="public" />
          </Suspense>
        </AuthGuard>
      }
    />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);
