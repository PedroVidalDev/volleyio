import {
  BallMode,
  Buttons,
  HitKind,
  MatchPhase,
  TEAM_LAYOUTS,
  TICK_RATE,
  TUTORIAL_STEP_COUNT,
  Team,
  TutorialMiss,
  TutorialStep,
  encodeInput,
} from '@volleyio/shared';
import { describe, expect, it } from 'vitest';

import { MatchEngine } from './MatchEngine.js';
import { TutorialDirector } from './TutorialDirector.js';

interface Touch {
  id: string;
  kind: HitKind;
}

function setUp() {
  const touches: Touch[] = [];
  const engine = new MatchEngine({
    onTouch: (player, kind, isServe) => {
      touches.push({ id: player.id, kind });
      director.onTouch(player, kind, isServe);
    },
    onPoint: (team) => director.onPoint(team),
  });
  engine.layout = TEAM_LAYOUTS[2];
  const human = engine.addPlayer('human', 'Ana', Team.A, false, 0);
  const attacker = engine.addPlayer('attacker', 'Spike', Team.B, true, 0);
  const director: TutorialDirector = new TutorialDirector(engine, human.id, attacker.id, () => 0.5);
  director.start();
  let seq = 1;
  /** Plays `seconds`, sending the human's input each tick when `input` gives one. */
  const play = (seconds: number, input?: () => { mx?: number; mz?: number; buttons?: number } | undefined) => {
    for (let i = 0; i < seconds * TICK_RATE; i++) {
      const move = input?.();
      if (move) {
        const { mx = 0, mz = 0, buttons = 0 } = move;
        engine.enqueueInputs(human.id, [encodeInput({ seq: seq++, mx, mz, ax: 0, az: 0, buttons })]);
      }
      engine.step();
      director.update();
    }
  };
  /** Skips steps until `step` is the current one and its drill is running. */
  const skipTo = (step: number) => {
    while (director.step < step) {
      director.skip();
      play(1.9);
    }
    play(1.6);
  };
  return { engine, director, human, attacker, touches, play, skipTo };
}

describe('TutorialDirector', () => {
  it('starts with the move step, the ball resting and the attacker on the bench', () => {
    const { engine, director, attacker } = setUp();
    expect(director.step).toBe(TutorialStep.Move);
    expect(engine.drills).toBe(true);
    expect(engine.ball.mode).toBe(BallMode.Dead);
    expect(attacker.isBot).toBe(false);
    expect(Math.abs(attacker.sim.x)).toBeGreaterThan(4.5);
  });

  it('checks off walking, sprinting and jumping, then moves on', () => {
    const { director, play } = setUp();
    play(0.5, () => ({ mx: 1 }));
    expect(director.step).toBe(TutorialStep.Move);
    play(0.5, () => ({ mx: -1 }));
    expect(director.stepDone).toBe(true);
    play(2);
    expect(director.step).toBe(TutorialStep.Sprint);
    expect(director.stepDone).toBe(false);

    play(1.4, () => ({ mx: 1 }));
    expect(director.stepDone).toBe(false);
    play(1.4, () => ({ mx: -1, buttons: Buttons.Sprint }));
    expect(director.stepDone).toBe(true);
    play(2);
    expect(director.step).toBe(TutorialStep.Jump);

    let ticks = 0;
    const jump = (chargeTicks: number) => () => ({ buttons: ticks++ < chargeTicks ? Buttons.JumpHeld : 0 });
    play(1, jump(1));
    expect(director.miss).toBe(TutorialMiss.WeakJump);
    expect(director.stepDone).toBe(false);
    ticks = 0;
    play(1, jump(24));
    expect(director.stepDone).toBe(true);
  });

  it('a bot standing in for the player serves an ace and receives the next ball', () => {
    const { engine, director, human, play, skipTo } = setUp();
    skipTo(TutorialStep.Serve);
    human.isBot = true;
    play(2);
    expect(engine.serverId).toBe(human.id);
    for (let i = 0; i < 10 && director.step === TutorialStep.Serve; i++) play(2);
    expect(director.step).toBe(TutorialStep.Receive);
    for (let i = 0; i < 10 && director.step === TutorialStep.Receive; i++) play(2);
    expect(director.step).toBe(TutorialStep.Dive);
  });

  it('drops the ball when nobody plays it, says so, and throws it again', () => {
    const { engine, director, play, skipTo } = setUp();
    skipTo(TutorialStep.Receive);
    expect(engine.phase).toBe(MatchPhase.Rally);
    expect(engine.ball.mode).toBe(BallMode.Flight);
    const version = engine.ballVersion;
    play(2.5);
    expect(director.miss).toBe(TutorialMiss.Dropped);
    expect(engine.score).toEqual([0, 0]);
    play(1);
    expect(engine.ballVersion).toBeGreaterThan(version);
    expect(engine.ball.mode).toBe(BallMode.Flight);
    expect(director.step).toBe(TutorialStep.Receive);
  });

  it('the dive drill wants a dive, not a bump', () => {
    const { director, human, skipTo } = setUp();
    skipTo(TutorialStep.Dive);
    director.onTouch(human, HitKind.Bump, false);
    expect(director.miss).toBe(TutorialMiss.WrongTouch);
    expect(director.stepDone).toBe(false);
  });

  it('a set counts only when made with E and aimed near the net, on your own side', () => {
    const { director, human, play, skipTo } = setUp();
    skipTo(TutorialStep.Set);
    human.sim.aimX = 0;
    human.sim.aimZ = -1.5;
    director.onTouch(human, HitKind.Bump, false);
    expect(director.miss).toBe(TutorialMiss.WrongTouch);

    play(2);
    human.sim.aimZ = -6;
    director.onTouch(human, HitKind.Set, false);
    expect(director.miss).toBe(TutorialMiss.SetTooFar);

    play(2);
    human.sim.aimZ = 3;
    director.onTouch(human, HitKind.Set, false);
    expect(director.miss).toBe(TutorialMiss.SetTooFar);

    play(2);
    human.sim.aimZ = -1.5;
    director.onTouch(human, HitKind.Set, false);
    expect(director.stepDone).toBe(true);
  });

  it('a bot standing in for the player sets the pass with E', () => {
    const { director, human, touches, play, skipTo } = setUp();
    skipTo(TutorialStep.Set);
    human.isBot = true;
    for (let i = 0; i < 10 && director.step === TutorialStep.Set; i++) play(1);
    expect(touches.find((t) => t.id === human.id)?.kind).toBe(HitKind.Set);
    expect(director.step).toBe(TutorialStep.Block);
  });

  it('the block drill calls the attacker, who spikes the set at the net', () => {
    const { engine, attacker, touches, play, skipTo } = setUp();
    skipTo(TutorialStep.Block);
    expect(attacker.isBot).toBe(true);
    expect(engine.touchTeam).toBe(Team.B);
    expect(engine.touchCount).toBe(2);
    for (let i = 0; i < 8 && !touches.some((t) => t.id === attacker.id); i++) play(1);
    expect(touches.find((t) => t.id === attacker.id)?.kind).toBe(HitKind.Spike);
  });

  it('benches the attacker again after the block drill and ends after the spike', () => {
    const { director, attacker, human, play, skipTo } = setUp();
    skipTo(TutorialStep.Spike);
    expect(attacker.isBot).toBe(false);
    director.onTouch(human, HitKind.Spike, false);
    expect(director.stepDone).toBe(true);
    play(2);
    expect(director.step).toBe(TUTORIAL_STEP_COUNT);
    director.skip();
    expect(director.step).toBe(TUTORIAL_STEP_COUNT);
  });

  it('keeps no score and never starts a rally by itself', () => {
    const { engine, play, skipTo } = setUp();
    skipTo(TutorialStep.Receive);
    play(8);
    expect(engine.score).toEqual([0, 0]);
    expect(engine.phase).not.toBe(MatchPhase.PreServe);
  });
});
