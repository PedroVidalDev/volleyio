import type { RefObject } from 'react';

import type { MatchRuntime } from '@/game/runtime/MatchRuntime';

/** Training: you + bots, pausable. Private: the room joined from the waiting room. */
export type MatchMode = 'training' | 'private';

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

export interface BannerMessage {
  title: string;
  subtitle?: string;
  team?: number;
}
