import type { RefObject } from 'react';

import type { MatchRuntime } from '@/game/runtime/MatchRuntime';

/**
 * Training: you + bots, pausable. Private: the room joined from the lobby. Public: a quick match.
 * Tutorial: you alone on the court, one drill per step, pausable.
 */
export type MatchMode = 'training' | 'private' | 'public' | 'tutorial';

/** Match over: start another one yourself, wait for the host, or only go back to the lobby. */
export type RematchMode = 'available' | 'waitHost' | 'none';

/**
 * What the match is worth: PDL (ranked quick match), nothing because a guest plays it (friendly
 * quick match), or nothing because the mode is never ranked (training, private room).
 */
export type MatchStakes = 'ranked' | 'friendly' | 'none';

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
