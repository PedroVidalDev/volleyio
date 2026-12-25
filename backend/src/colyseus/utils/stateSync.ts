import { STAMINA_MAX } from '@volleyio/shared';

import { PlayerState, type VolleyState } from '../schemas/VolleyState.js';
import type { MatchEngine } from '../simulation/MatchEngine.js';
import type { TutorialDirector } from '../simulation/TutorialDirector.js';
import type { EnginePlayer } from '../simulation/types.js';

/**
 * A complete player state: body fields are filled right away, so a patch sent before the next
 * engine sync never shows the new player without a position.
 */
export function createPlayerState(player: EnginePlayer): PlayerState {
  const state = new PlayerState();
  state.id = player.id;
  state.name = player.name;
  state.team = player.team;
  state.isBot = player.isBot;
  syncPlayerState(state, player);
  return state;
}

/** Copies the authoritative engine snapshot into the replicated schema (only changed fields get patched). */
export function syncStateFromEngine(state: VolleyState, engine: MatchEngine): void {
  state.phase = engine.phase;
  state.tick = engine.tick;
  state.paused = engine.paused;
  state.scoreA = engine.score[0];
  state.scoreB = engine.score[1];
  state.servingTeam = engine.servingTeam;
  state.serverId = engine.serverId;
  state.touchTeam = engine.touchTeam;
  state.touchCount = engine.touchCount;
  state.serveInProgress = engine.serveInProgress;
  state.ballFromServe = engine.ballFromServe;
  state.lastToucherId = engine.lastToucherId;
  state.telegraphTeam = engine.telegraph.team;
  state.telegraphX = engine.telegraph.x;
  state.telegraphZ = engine.telegraph.z;
  state.lastPointTeam = engine.lastPointTeam;
  state.pointReason = engine.pointReason;
  state.winnerTeam = engine.winnerTeam;

  const ball = engine.ball;
  const ballState = state.ball;
  ballState.x = ball.x;
  ballState.y = ball.y;
  ballState.z = ball.z;
  ballState.vx = ball.vx;
  ballState.vy = ball.vy;
  ballState.vz = ball.vz;
  ballState.mode = ball.mode;
  ballState.pace = ball.pace;
  ballState.force = ball.force;

  for (const player of engine.players) {
    const view = state.players.get(player.id);
    if (view) syncPlayerState(view, player);
  }
}

function syncPlayerState(view: PlayerState, player: EnginePlayer): void {
  const sim = player.sim;
  view.x = sim.x;
  view.y = sim.y;
  view.z = sim.z;
  view.yaw = sim.yaw;
  view.action = sim.action;
  view.stamina = Math.round((sim.stamina / STAMINA_MAX) * 100);
}

/** Tutorial progress, for the client's prompt card and checklist. */
export function syncTutorialState(state: VolleyState, tutorial: TutorialDirector): void {
  state.tutorialStep = tutorial.step;
  state.tutorialStepDone = tutorial.stepDone;
  state.tutorialMiss = tutorial.miss;
}
