import {
  BallMode,
  Buttons,
  ChargeKind,
  MatchPhase,
  ServeState,
  TEAM_LAYOUTS,
  Team,
  encodeInput,
  type TeamSize,
} from '@volleyio/shared';
import { describe, expect, it } from 'vitest';

import { MatchEngine } from './MatchEngine.js';

const SERVER_SLOT = TEAM_LAYOUTS[4].serverSlot;

function fillBots(engine: MatchEngine, skip?: { team: Team; slot: number }): void {
  let id = 0;
  for (const team of [Team.A, Team.B]) {
    for (let slot = 0; slot < engine.layout.formation.length; slot++) {
      if (skip && skip.team === team && skip.slot === slot) continue;
      engine.addPlayer(`bot-${id++}`, 'Bot', team, true, slot);
    }
  }
}

describe('MatchEngine', () => {
  it('plays real rallies between 8 bots', () => {
    let touches = 0;
    let points = 0;
    const engine = new MatchEngine({ onTouch: () => touches++, onPoint: () => points++ });
    fillBots(engine);
    engine.startMatch();
    for (let i = 0; i < 60 * 180; i++) engine.step();
    expect(points).toBeGreaterThan(4);
    expect(touches / points).toBeGreaterThan(2);
    expect(engine.score[0] + engine.score[1]).toBe(points);
  });

  it.each([2, 3] satisfies TeamSize[])('plays real rallies with %i players per team', (size) => {
    let points = 0;
    const engine = new MatchEngine({ onPoint: () => points++ });
    engine.layout = TEAM_LAYOUTS[size];
    fillBots(engine);
    expect(engine.players).toHaveLength(size * 2);
    engine.startMatch();
    // Small teams play longer rallies: simulate 5 minutes.
    for (let i = 0; i < 60 * 300; i++) engine.step();
    expect(points).toBeGreaterThan(4);
    expect(engine.score[0] + engine.score[1]).toBe(points);
  });

  it('waits for the human server to toss, then serves on the next click', () => {
    const engine = new MatchEngine();
    engine.addPlayer('human', 'Human', Team.A, false, SERVER_SLOT);
    fillBots(engine, { team: Team.A, slot: SERVER_SLOT });
    engine.startMatch();
    for (let i = 0; i < 60 * 3; i++) engine.step();
    expect(engine.phase).toBe(MatchPhase.PreServe);
    expect(engine.serverId).toBe('human');
    expect(engine.ball.mode).toBe(BallMode.Held);

    let seq = 1;
    const send = (buttons: number): void => {
      engine.enqueueInputs('human', [encodeInput({ seq: seq++, mx: 0, mz: 0, ax: 0, az: 6, buttons })]);
      engine.step();
    };
    send(Buttons.PrimaryPressed);
    expect(engine.phase).toBe(MatchPhase.Rally);
    expect(engine.getPlayer('human')?.sim.serveState).toBe(ServeState.Tossed);

    // Keep clicking until the tossed ball comes down into the bump zone.
    for (let i = 0; i < 90 && engine.serveInProgress; i++) send(i % 30 === 0 ? Buttons.PrimaryPressed : 0);
    expect(engine.serveInProgress).toBe(false);
    expect(engine.touchTeam).toBe(Team.A);
    expect(engine.trajectory.landZ).toBeGreaterThan(0);
  });

  it('ignores inputs with stale sequence numbers', () => {
    const engine = new MatchEngine();
    const human = engine.addPlayer('human', 'Human', Team.A, false, 0);
    engine.enqueueInputs('human', [encodeInput({ seq: 3, mx: 1, mz: 0, ax: 0, az: 0, buttons: 0 })]);
    engine.enqueueInputs('human', [
      encodeInput({ seq: 2, mx: 1, mz: 0, ax: 0, az: 0, buttons: 0 }),
      ['bad'],
      encodeInput({ seq: 4, mx: 1, mz: 0, ax: 0, az: 0, buttons: 0 }),
    ]);
    expect(human.inputQueue.map((i) => i.seq)).toEqual([3, 4]);
  });

  it('a gap in the inputs keeps a charge held instead of firing it', () => {
    const engine = new MatchEngine();
    const human = engine.addPlayer('human', 'Human', Team.A, false, 0);
    let seq = 1;
    const send = (buttons: number): void => {
      engine.enqueueInputs('human', [encodeInput({ seq: seq++, mx: 0, mz: 0, ax: 0, az: 5, buttons })]);
      engine.step();
    };
    for (let i = 0; i < 10; i++) send(Buttons.JumpHeld);
    for (let i = 0; i < 60; i++) engine.step();
    expect(human.sim.grounded).toBe(true);
    expect(human.sim.charge).toBe(ChargeKind.Jump);
    send(0);
    expect(human.sim.grounded).toBe(false);
  });
});
