import type { RefObject } from 'react';

import type { MatchRuntime } from '@/game/runtime/MatchRuntime';

/** Training: you + bots, pausable. Private: the room joined from the lobby. Public: a quick match. */
export type MatchMode = 'training' | 'private' | 'public';

/** Match over: start another one yourself, wait for the host, or only go back to the lobby. */
export type RematchMode = 'available' | 'waitHost' | 'none';

export interface MatchProps {
  mode: MatchMode;
}

export type SessionStatus = 'connecting' | 'ready' | 'error' | 'closed';

export interface MatchSession {
  hostRef: RefObject<HTMLDivElement | null>;
  runtime: MatchRuntime | null;
  status: SessionStatus;
  error: string;
}

/** How a banner feels to the local player: a point for their team, or one against it. */
export type BannerTone = 'won' | 'lost';

export interface BannerMessage {
  title: string;
  subtitle?: string;
  team?: number;
  tone?: BannerTone;
}
