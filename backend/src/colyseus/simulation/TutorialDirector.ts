import {
  BALL_GRAVITY,
  BALL_RADIUS,
  COURT_HALF_WIDTH,
  HitKind,
  SPRINT_SPEED,
  TICK_RATE,
  TUTORIAL_SET_ZONE_DEPTH,
  TUTORIAL_STEP_COUNT,
  Team,
  TutorialMiss,
  TutorialStep,
  WALK_SPEED,
  teamSide,
  teleportPlayer,
  yawTowardNet,
  type BallSim,
} from '@volleyio/shared';

import type { MatchEngine } from './MatchEngine.js';
import type { EnginePlayer } from './types.js';

/** The human plays team A: every spot below is a distance from the net (depth) on one side. */
const HUMAN_TEAM = Team.A;
const OPPONENT_TEAM = Team.B;

const MOVE_GOAL_METERS = 4;
const SPRINT_GOAL_SECONDS = 1;
/** Halfway between walking and sprinting: only a real sprint counts. */
const SPRINT_MIN_SPEED = (WALK_SPEED + SPRINT_SPEED) / 2;
/** Only a charged jump gets this high (a tap reaches about 0.75 m). */
const JUMP_GOAL_HEIGHT = 1.1;

/** Time to read a step before its ball comes, to see a miss before the retry, to enjoy a success. */
const INTRO_TICKS = Math.round(1.5 * TICK_RATE);
const RETRY_TICKS = Math.round(1.6 * TICK_RATE);
const NEXT_STEP_TICKS = Math.round(1.8 * TICK_RATE);

/** Where the human stands for each ball drill (x, depth), and where the attacker waits on the bench. */
const HUMAN_SPOT = {
  start: { x: 0, depth: 5 },
  receive: { x: 0, depth: 6 },
  dive: { x: 0, depth: 5 },
  set: { x: 1, depth: 2 },
  block: { x: 0, depth: 0.7 },
  spike: { x: 0, depth: 3.6 },
} as const;
/** How far to the side of the human the dive drill's ball lands. */
const DIVE_BALL_OFFSET = 4;
const ATTACKER_SPOT = { x: 0, depth: 2.6 } as const;
const BENCH_SPOT = { x: 8, depth: 3 } as const;
const RESTING_BALL = { x: 2.5, depth: 7 } as const;

type Stage = 'intro' | 'playing' | 'done' | 'retry' | 'finished';

/** A ball about to be launched: position and velocity, plus who already touched it how many times. */
interface DrillLaunch {
  ball: Omit<BallSim, 'mode'>;
  touchTeam: number;
  touchCount: number;
}

/** Velocity of a high arc from (x, y, z) that peaks at `apex` and lands on (toX, toZ). */
function lob(x: number, y: number, z: number, toX: number, toZ: number, apex: number): DrillLaunch['ball'] {
  const vy = Math.sqrt(2 * BALL_GRAVITY * (apex - y));
  const flight = vy / BALL_GRAVITY + Math.sqrt((2 * (apex - BALL_RADIUS)) / BALL_GRAVITY);
  return { x, y, z, vx: (toX - x) / flight, vy, vz: (toZ - z) / flight };
}

/**
 * Runs the interactive tutorial on a MatchEngine in drill mode: one human (team A) alone on the
 * court and a benched opponent bot that only plays the block drill. Each step sets up its
 * situation, checks the move from the engine's own touches and points (server-authoritative),
 * then moves on; a miss explains itself (`miss`) and the same drill starts again.
 */
export class TutorialDirector {
  step: number = TutorialStep.Move;
  /** The current step was just done: the next one starts shortly. */
  stepDone = false;
  miss: TutorialMiss = TutorialMiss.None;

  private stage: Stage = 'intro';
  private stageEndTick = 0;
  private moved = 0;
  private sprintTicks = 0;
  /** Highest point of the jump in progress (0 on the ground). */
  private jumpPeak = 0;
  private lastX = 0;
  private lastZ = 0;
  /** The dive drill alternates sides. */
  private diveSide = 1;

  constructor(
    private readonly engine: MatchEngine,
    private readonly humanId: string,
    private readonly attackerId: string,
    private readonly random: () => number = Math.random,
  ) {
    engine.drills = true;
  }

  start(): void {
    this.place(this.human(), HUMAN_SPOT.start);
    this.setUpStep(TutorialStep.Move);
  }

  /** Counts the current step as done (stuck players can move on). */
  skip(): void {
    if (this.stage === 'intro' || this.stage === 'playing' || this.stage === 'retry') this.succeed();
  }

  /** Once per engine tick, after engine.step(). */
  update(): void {
    const tick = this.engine.tick;
    if ((this.stage === 'intro' || this.stage === 'retry') && tick >= this.stageEndTick) this.launchDrill();
    else if (this.stage === 'done' && tick >= this.stageEndTick) this.nextStep();
    else if (this.stage === 'playing') this.checkBodyGoal();
  }

  onTouch(player: EnginePlayer, kind: HitKind, isServe: boolean): void {
    if (this.stage !== 'playing' || player.id !== this.humanId || isServe) return;
    switch (this.step) {
      case TutorialStep.Receive:
        if (kind === HitKind.Bump || kind === HitKind.Dig) this.succeed();
        return;
      case TutorialStep.Dive:
        if (kind === HitKind.Dig) this.succeed();
        else this.fail(TutorialMiss.WrongTouch);
        return;
      case TutorialStep.Set:
        if (kind !== HitKind.Set) this.fail(TutorialMiss.WrongTouch);
        else if (isInSetZone(player)) this.succeed();
        else this.fail(TutorialMiss.SetTooFar);
        return;
      case TutorialStep.Block:
        if (kind === HitKind.Block) this.succeed();
        else this.fail(TutorialMiss.WrongTouch);
        return;
      case TutorialStep.Spike:
        if (kind === HitKind.Spike) this.succeed();
        else this.fail(TutorialMiss.WrongTouch);
        return;
    }
  }

  /**
   * The play ended: an ace for the serve drill. In every other drill a point against the human is a
   * dropped ball; a point for them is the opponents' own error (the attacker's spike out): try again.
   */
  onPoint(team: Team): void {
    if (this.stage !== 'playing') return;
    if (this.step === TutorialStep.Serve) {
      if (team === HUMAN_TEAM) this.succeed();
      else this.fail(TutorialMiss.ServeFault);
      return;
    }
    this.fail(team === HUMAN_TEAM ? TutorialMiss.None : TutorialMiss.Dropped);
  }

  // ---------------------------------------------------------------- steps

  private setUpStep(step: number): void {
    this.step = step;
    this.stepDone = false;
    this.miss = TutorialMiss.None;
    this.moved = 0;
    this.sprintTicks = 0;
    this.jumpPeak = 0;
    this.setStage('intro', step <= TutorialStep.Jump ? 0 : INTRO_TICKS);
    this.bench();
    this.restBall();
  }

  private nextStep(): void {
    if (this.step + 1 < TUTORIAL_STEP_COUNT) {
      this.setUpStep(this.step + 1);
      return;
    }
    this.step = TUTORIAL_STEP_COUNT;
    this.stepDone = false;
    this.miss = TutorialMiss.None;
    this.stage = 'finished';
    this.bench();
    this.restBall();
  }

  private succeed(): void {
    this.stepDone = true;
    this.miss = TutorialMiss.None;
    this.setStage('done', NEXT_STEP_TICKS);
  }

  private fail(miss: TutorialMiss): void {
    this.miss = miss;
    this.setStage('retry', RETRY_TICKS);
  }

  private setStage(stage: Stage, ticks: number): void {
    this.stage = stage;
    this.stageEndTick = this.engine.tick + ticks;
  }

  /** Starts (or restarts) the current step's situation. */
  private launchDrill(): void {
    this.stage = 'playing';
    const human = this.human();
    this.lastX = human.sim.x;
    this.lastZ = human.sim.z;
    switch (this.step) {
      case TutorialStep.Serve:
        this.engine.startServe(this.humanId);
        return;
      case TutorialStep.Receive:
        this.place(human, HUMAN_SPOT.receive);
        this.launch(this.receiveBall(human));
        return;
      case TutorialStep.Dive:
        this.place(human, HUMAN_SPOT.dive);
        this.launch(this.diveBall(human));
        return;
      case TutorialStep.Set:
        this.place(human, HUMAN_SPOT.set);
        this.launch(passBall(human));
        return;
      case TutorialStep.Block:
        this.place(human, HUMAN_SPOT.block);
        this.callAttacker();
        this.launch(opponentSetBall());
        return;
      case TutorialStep.Spike:
        this.place(human, HUMAN_SPOT.spike);
        this.launch(setBallFor(human));
        return;
    }
  }

  /** Move, sprint and jump steps: checked on the human's body every tick. */
  private checkBodyGoal(): void {
    const sim = this.human().sim;
    const distance = Math.hypot(sim.x - this.lastX, sim.z - this.lastZ);
    this.lastX = sim.x;
    this.lastZ = sim.z;
    if (this.step === TutorialStep.Move) {
      this.moved += distance;
      if (this.moved >= MOVE_GOAL_METERS) this.succeed();
    } else if (this.step === TutorialStep.Sprint) {
      if (sim.grounded && Math.hypot(sim.vx, sim.vz) >= SPRINT_MIN_SPEED) this.sprintTicks++;
      if (this.sprintTicks >= SPRINT_GOAL_SECONDS * TICK_RATE) this.succeed();
    } else if (this.step === TutorialStep.Jump) {
      this.checkJump(sim.y, sim.grounded);
    }
  }

  /** A charged jump succeeds; landing from a weak one says to hold Space longer (no retry wait). */
  private checkJump(y: number, grounded: boolean): void {
    if (y >= JUMP_GOAL_HEIGHT) {
      this.succeed();
      return;
    }
    if (!grounded) {
      this.jumpPeak = Math.max(this.jumpPeak, y);
      return;
    }
    if (this.jumpPeak > 0) this.miss = TutorialMiss.WeakJump;
    this.jumpPeak = 0;
  }

  // ---------------------------------------------------------------- drills

  /** A serve-like ball from the far end that lands near the human (where they stand at launch). */
  private receiveBall(human: EnginePlayer): DrillLaunch {
    const side = teamSide(HUMAN_TEAM);
    const toX = clampX(human.sim.x + (this.random() - 0.5) * 2.4);
    const toZ = human.sim.z + (this.random() - 0.5) * 2 * side;
    const fromX = (this.random() - 0.5) * 3;
    return { ball: lob(fromX, 2.6, -side * 10.6, toX, toZ, 5.4), touchTeam: OPPONENT_TEAM, touchCount: 1 };
  }

  /** A quick low ball from a tip at the net, landing well to one side: a dive reaches it in time. */
  private diveBall(human: EnginePlayer): DrillLaunch {
    const side = teamSide(HUMAN_TEAM);
    this.diveSide = -this.diveSide;
    const toX = clampX(human.sim.x + this.diveSide * DIVE_BALL_OFFSET);
    return { ball: lob(0, 2.4, -side * 3, toX, human.sim.z - side * 0.5, 3), touchTeam: OPPONENT_TEAM, touchCount: 1 };
  }

  private callAttacker(): void {
    const attacker = this.engine.getPlayer(this.attackerId);
    if (!attacker) return;
    this.place(attacker, ATTACKER_SPOT);
    attacker.isBot = true;
  }

  /** Back to the bench, off the court: the bot AI no longer moves it. */
  private bench(): void {
    const attacker = this.engine.getPlayer(this.attackerId);
    if (!attacker || !attacker.isBot) return;
    attacker.isBot = false;
    this.place(attacker, BENCH_SPOT);
  }

  // ---------------------------------------------------------------- helpers

  private human(): EnginePlayer {
    const human = this.engine.getPlayer(this.humanId);
    if (!human) throw new Error('Tutorial without its player.');
    return human;
  }

  private place(player: EnginePlayer, spot: { x: number; depth: number }): void {
    const side = teamSide(player.team);
    teleportPlayer(player.sim, spot.x, spot.depth * side, yawTowardNet(side));
  }

  private launch(drill: DrillLaunch): void {
    this.engine.launchBall(drill.ball, drill.touchTeam, drill.touchCount);
  }

  private restBall(): void {
    this.engine.holdPlay(RESTING_BALL.x, RESTING_BALL.depth * teamSide(HUMAN_TEAM));
  }
}

/** A teammate's pass from the back court, landing right where the human stands. */
function passBall(human: EnginePlayer): DrillLaunch {
  const side = teamSide(HUMAN_TEAM);
  return { ball: lob(-1.8, 1, side * 7.5, human.sim.x, human.sim.z, 5), touchTeam: HUMAN_TEAM, touchCount: 1 };
}

/** A teammate's high set near the net, in front of the human: their attack is the third touch. */
function setBallFor(human: EnginePlayer): DrillLaunch {
  const side = teamSide(HUMAN_TEAM);
  const toX = Math.max(-3, Math.min(3, human.sim.x));
  return { ball: lob(1.2, 1, side * 1.6, toX, side * 0.9, 5.6), touchTeam: HUMAN_TEAM, touchCount: 2 };
}

/** The opponents' set at the net, in front of their attacker: the bot attacks it as their third touch. */
function opponentSetBall(): DrillLaunch {
  const side = teamSide(OPPONENT_TEAM);
  return { ball: lob(1.8, 1, side * 6.5, ATTACKER_SPOT.x, side * 0.9, 5.3), touchTeam: OPPONENT_TEAM, touchCount: 2 };
}

function isInSetZone(player: EnginePlayer): boolean {
  const depth = player.sim.aimZ * player.sim.side;
  return depth > 0 && depth <= TUTORIAL_SET_ZONE_DEPTH && Math.abs(player.sim.aimX) <= COURT_HALF_WIDTH;
}

function clampX(x: number): number {
  const limit = COURT_HALF_WIDTH - 0.8;
  return Math.max(-limit, Math.min(limit, x));
}
