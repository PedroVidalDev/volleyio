import type { MatchStateView, PlayerSim } from '@volleyio/shared';

import { useHudStore, type MatchHudState } from './hudStore';

const STAMINA_HUD_INTERVAL = 1 / 15;

/**
 * Bridge from the 60fps runtime to the React HUD store: writes only when a discrete value
 * actually changes (and throttles stamina), so HUD widgets never re-render every frame.
 */
export class MatchHudSync {
  private staminaTimer = 0;

  syncMatch(state: MatchStateView, localId: string, localServeState: number): void {
    const local = state.players.get(localId);
    const next: MatchHudState = {
      phase: state.phase as MatchHudState['phase'],
      scoreA: state.scoreA,
      scoreB: state.scoreB,
      servingTeam: state.servingTeam,
      touchTeam: state.touchTeam,
      touchCount: state.touchCount,
      lastPointTeam: state.lastPointTeam,
      pointReason: state.pointReason as MatchHudState['pointReason'],
      winnerTeam: state.winnerTeam,
      localTeam: local?.team ?? 0,
      localIsServer: state.serverId === localId,
      localIsHost: state.hostId === localId,
      localServeState,
      ranked: state.ranked,
      tutorialStep: state.tutorialStep,
      tutorialStepDone: state.tutorialStepDone,
      tutorialMiss: state.tutorialMiss,
    };
    const store = useHudStore.getState();
    const current = store.match;
    for (const key of Object.keys(next) as Array<keyof MatchHudState>) {
      if (next[key] !== current[key]) {
        store.setMatch(next);
        return;
      }
    }
  }

  syncStamina(dt: number, sim: PlayerSim): void {
    this.staminaTimer -= dt;
    if (this.staminaTimer > 0) return;
    this.staminaTimer = STAMINA_HUD_INTERVAL;
    const stamina = Math.round(sim.stamina);
    const store = useHudStore.getState();
    if (store.stamina !== stamina || store.exhausted !== sim.exhausted) store.setStamina(stamina, sim.exhausted);
  }
}
