import { MatchPhase, NO_TEAM, PointReason, STAMINA_MAX, TutorialMiss, type RankResult } from '@volleyio/shared';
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
  /** Tutorial: current step (TutorialStep), whether it was just done, why the last try missed (TutorialMiss). */
  tutorialStep: number;
  tutorialStepDone: boolean;
  tutorialMiss: number;
}

interface HudStore {
  match: MatchHudState;
  stamina: number;
  exhausted: boolean;
  /** True while the game is paused (pointer unlocked / menu open). */
  paused: boolean;
  /** Quick match over: the PDL it was worth, once the server recorded it. */
  rankResult: RankResult | null;
  /** F5 hides the aim (crosshair and floor ring); it stays hidden from one match to the next. */
  aimHidden: boolean;
  setMatch: (match: MatchHudState) => void;
  setStamina: (stamina: number, exhausted: boolean) => void;
  setPaused: (paused: boolean) => void;
  setRankResult: (result: RankResult) => void;
  toggleAim: () => void;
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
  tutorialStep: 0,
  tutorialStepDone: false,
  tutorialMiss: TutorialMiss.None,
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
  aimHidden: false,
  setMatch: (match) => set({ match }),
  setStamina: (stamina, exhausted) => set({ stamina, exhausted }),
  setPaused: (paused) => set({ paused }),
  setRankResult: (rankResult) => set({ rankResult }),
  toggleAim: () => set((state) => ({ aimHidden: !state.aimHidden })),
  reset: () =>
    set({ match: INITIAL_MATCH_HUD, stamina: STAMINA_MAX, exhausted: false, paused: true, rankResult: null }),
}));
