import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';

import { AuthGuard } from '@/guards/AuthGuard';
import { Lobby } from '@/pages/Lobby';
import { Login } from '@/pages/Login';
import { Register } from '@/pages/Register';

/** The 3D match (three.js + R3F) is loaded on demand so the menus open instantly. */
const Match = lazy(() => import('@/pages/Match').then((module) => ({ default: module.Match })));

const matchFallback = <div className="sky-background h-full" />;

export const AppRoutes = () => (
  <Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route
      path="/"
      element={
        <AuthGuard>
          <Lobby />
        </AuthGuard>
      }
    />
    <Route
      path="/training"
      element={
        <AuthGuard>
          <Suspense fallback={matchFallback}>
            <Match />
          </Suspense>
        </AuthGuard>
      }
    />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);
