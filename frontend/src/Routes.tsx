import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';

import { Lobby } from '@/pages/Lobby';

/** The 3D match (three.js + R3F) is loaded on demand so the lobby opens instantly. */
const Match = lazy(() => import('@/pages/Match').then((module) => ({ default: module.Match })));

export const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Lobby />} />
    <Route
      path="/training"
      element={
        <Suspense fallback={<div className="sky-background h-full" />}>
          <Match />
        </Suspense>
      }
    />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);
