import { MatchPhase, NO_TEAM, PointReason, STAMINA_MAX } from '@volleyio/shared';
import { create } from 'zustand';

import type { RosterEntry } from './types';

export interface MatchHudState {
  phase: MatchPhase;
  scoreA: number;
  scoreB: number;
  servingTeam: number;
  touchTeam: number;
  touchCount: number;
  lastPointTeam: number;
  pointReason: PointReason;
  winnerTeam: number;
  localTeam: number;
  localIsServer: boolean;
  /** Private rooms: the local player can start a rematch. */
  localIsHost: boolean;
  localServeState: number;
}

interface HudStore {
  roster: RosterEntry[];
  match: MatchHudState;
  stamina: number;
  exhausted: boolean;
  /** True while the game is paused (pointer unlocked / menu open). */
  paused: boolean;
  setRoster: (roster: RosterEntry[]) => void;
  setMatch: (match: MatchHudState) => void;
  setStamina: (stamina: number, exhausted: boolean) => void;
  setPaused: (paused: boolean) => void;
  reset: () => void;
}

export const INITIAL_MATCH_HUD: MatchHudState = {
  phase: MatchPhase.Waiting,
  scoreA: 0,
  scoreB: 0,
  servingTeam: 0,
  touchTeam: NO_TEAM,
  touchCount: 0,
  lastPointTeam: NO_TEAM,
  pointReason: PointReason.None,
  winnerTeam: NO_TEAM,
  localTeam: 0,
  localIsServer: false,
  localIsHost: false,
  localServeState: 0,
};

/**
 * Low-frequency HUD state. The runtime only writes here when a discrete value changes,
 * so the <Canvas> tree never re-renders because of HUD updates.
 */
export const useHudStore = create<HudStore>((set) => ({
  roster: [],
  match: INITIAL_MATCH_HUD,
  stamina: STAMINA_MAX,
  exhausted: false,
  paused: true,
  setRoster: (roster) => set({ roster }),
  setMatch: (match) => set({ match }),
  setStamina: (stamina, exhausted) => set({ stamina, exhausted }),
  setPaused: (paused) => set({ paused }),
  reset: () => set({ roster: [], match: INITIAL_MATCH_HUD, stamina: STAMINA_MAX, exhausted: false, paused: true }),
}));
