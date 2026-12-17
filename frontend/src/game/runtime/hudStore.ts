import { MatchPhase, NO_TEAM, PointReason, STAMINA_MAX, type RankResult } from '@volleyio/shared';
import { create } from 'zustand';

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
  /** Quick match worth PDL (false: friendly, a guest plays it); null until the room state arrives. */
  ranked: boolean | null;
}

interface HudStore {
  match: MatchHudState;
  stamina: number;
  exhausted: boolean;
  /** True while the game is paused (pointer unlocked / menu open). */
  paused: boolean;
  /** Quick match over: the PDL it was worth, once the server recorded it. */
  rankResult: RankResult | null;
  setMatch: (match: MatchHudState) => void;
  setStamina: (stamina: number, exhausted: boolean) => void;
  setPaused: (paused: boolean) => void;
  setRankResult: (result: RankResult) => void;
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
  ranked: null,
};

/**
 * Low-frequency HUD state. The runtime only writes here when a discrete value changes,
 * so the <Canvas> tree never re-renders because of HUD updates.
 */
export const useHudStore = create<HudStore>((set) => ({
  match: INITIAL_MATCH_HUD,
  stamina: STAMINA_MAX,
  exhausted: false,
  paused: true,
  rankResult: null,
  setMatch: (match) => set({ match }),
  setStamina: (stamina, exhausted) => set({ stamina, exhausted }),
  setPaused: (paused) => set({ paused }),
  setRankResult: (rankResult) => set({ rankResult }),
  reset: () =>
    set({ match: INITIAL_MATCH_HUD, stamina: STAMINA_MAX, exhausted: false, paused: true, rankResult: null }),
}));
