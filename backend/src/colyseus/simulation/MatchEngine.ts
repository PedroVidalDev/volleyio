import {
  BALL_RADIUS,
  BallEvent,
  BallMode,
  Buttons,
  DEFAULT_TEAM_SIZE,
  FIXED_DT,
  HitKind,
  MATCH_START_DELAY_SECONDS,
  MAX_TOUCHES,
  MatchPhase,
  NO_TEAM,
  POINTS_TO_WIN,
  POINT_PAUSE_SECONDS,
  PlayerAction,
  PlayerEvent,
  PointReason,
  SPIKE_ZONE,
  ServeState,
  TEAM_LAYOUTS,
  TOSS_FORWARD_SPEED,
  TOSS_UP_SPEED,
  Team,
  WIN_BY,
  activeHitKind,
  applyHit,
  copyBall,
  createBall,
  createPlayerSim,
  createTrajectory,
  decodeInput,
  formationPosition,
  hitZoneOverlap,
  isInsideCourt,
  otherTeam,
  predictTrajectory,
  servePosition,
  sideOfZ,
  stepBall,
  stepPlayer,
  teamOfSide,
  teamSide,
  teleportPlayer,
  yawTowardNet,
  type BallSim,
  type PlayerInput,
  type Point2,
  type TeamLayout,
} from '@volleyio/shared';

import { BotAI } from './BotAI.js';
import type { EnginePlayer, MatchEngineListener } from './types.js';

const MAX_QUEUED_INPUTS = 30;
/** When the queue grows past this, consume two inputs in one tick to catch up. */
const QUEUE_CATCH_UP_THRESHOLD = 4;
/** After this many ticks without input, simulate the player idle (tab hidden, lag spike). */
const STARVATION_TICKS = 15;
/** Held buttons that charge an action, which would fire if a gap in the inputs released them. */
const CHARGE_BUTTONS = Buttons.JumpHeld | Buttons.PrimaryHeld | Buttons.SetHeld;
const BLOCK_NET_DISTANCE = 1.6;
const OWN_SIDE_TOLERANCE = 0.3;
const HELD_BALL_HEIGHT = 1.15;
const TOSS_START_HEIGHT = 1.5;
/** A spike counts as imminent once the ball is this close to an airborne attacker's spike zone. */
const TELEGRAPH_RANGE = 2.6;

/** Where and how fast a drill ball starts; it always starts at normal pace and with no force. */
export type BallLaunch = Pick<BallSim, 'x' | 'y' | 'z' | 'vx' | 'vy' | 'vz'>;

function createInput(): PlayerInput {
  return { seq: 0, mx: 0, mz: 0, ax: 0, az: 0, buttons: 0 };
}

/**
 * Authoritative 4v4 volleyball simulation: fixed 60Hz ticks, touches, rules, scoring and rotation.
 * Pure TypeScript with no Colyseus dependency so it can be unit tested headless.
 */
export class MatchEngine {
  readonly players: EnginePlayer[] = [];
  /** Formation, front row, server slot and rotation for this match's team size (set before adding players). */
  layout: TeamLayout = TEAM_LAYOUTS[DEFAULT_TEAM_SIZE];
  /** Where an imminent spike would land (team NO_TEAM when no spike is coming). */
  readonly telegraph = { team: NO_TEAM as number, x: 0, z: 0 };
  private readonly telegraphBall = createBall();
  private readonly telegraphTrajectory = createTrajectory();
  readonly ball = createBall();
  readonly trajectory = createTrajectory();

  phase: MatchPhase = MatchPhase.Waiting;
  phaseTime = 0;
  tick = 0;
  paused = false;
  readonly score: [number, number] = [0, 0];
  servingTeam: Team = Team.A;
  serverId = '';
  touchTeam: number = NO_TEAM;
  touchCount = 0;
  lastToucherId = '';
  lastTouchTeam: number = NO_TEAM;
  lastTouchWasBlock = false;
  /** Ball tossed, serve contact still pending. */
  serveInProgress = false;
  /** The ball in play came straight from the serve: the other team may only receive it, not block or spike it. */
  ballFromServe = false;
  /**
   * The serve was hit but has not crossed the net yet: nobody on the serving team may play it, and it
   * landing on their side (or out on their end) is a serve fault.
   */
  get serveOnOwnSide(): boolean {
    return this.ballFromServe && this.touchTeam === this.servingTeam;
  }
  lastPointTeam: number = NO_TEAM;
  pointReason: PointReason = PointReason.None;
  winnerTeam: number = NO_TEAM;
  /** Increments whenever the ball trajectory changes discontinuously (touch, toss, net, reset). */
  ballVersion = 0;
  /**
   * Drills (tutorial): the owner runs play with holdPlay, startServe and launchBall. A point ends
   * the play but keeps no score and never rotates, and no rally starts by itself.
   */
  drills = false;

  private readonly bots = new BotAI(this);
  private readonly idleInput = createInput();
  private readonly initialSlots = new Map<string, number>();
  private readonly spot: Point2 = { x: 0, z: 0 };

  constructor(private readonly listener: MatchEngineListener = {}) {}

  addPlayer(id: string, name: string, team: Team, isBot: boolean, slot: number): EnginePlayer {
    const player: EnginePlayer = {
      id,
      name,
      team,
      isBot,
      slot,
      sim: createPlayerSim(teamSide(team)),
      inputQueue: [],
      botInput: createInput(),
      lastReceivedSeq: -1,
      ack: 0,
      starvedTicks: 0,
      heldButtons: 0,
    };
    this.players.push(player);
    this.initialSlots.set(id, slot);
    return player;
  }

  /** Only used before the match starts (waiting room team changes and departures). */
  removePlayer(id: string): void {
    const index = this.players.findIndex((p) => p.id === id);
    if (index >= 0) this.players.splice(index, 1);
    this.initialSlots.delete(id);
  }

  getPlayer(id: string): EnginePlayer | undefined {
    return this.players.find((p) => p.id === id);
  }

  /** Validates and queues a batch of untrusted inputs from a human client. */
  enqueueInputs(id: string, batch: unknown[]): void {
    const player = this.getPlayer(id);
    if (!player || player.isBot) return;
    for (const wire of batch) {
      const input = createInput();
      if (!decodeInput(wire, input) || input.seq <= player.lastReceivedSeq) continue;
      player.lastReceivedSeq = input.seq;
      player.inputQueue.push(input);
    }
    if (player.inputQueue.length > MAX_QUEUED_INPUTS) {
      player.inputQueue.splice(0, player.inputQueue.length - MAX_QUEUED_INPUTS);
    }
  }

  startMatch(): void {
    this.score[0] = 0;
    this.score[1] = 0;
    this.winnerTeam = NO_TEAM;
    this.lastPointTeam = NO_TEAM;
    this.pointReason = PointReason.None;
    this.servingTeam = Team.A;
    for (const p of this.players) p.slot = this.initialSlots.get(p.id) ?? p.slot;
    this.startRally();
    this.phase = MatchPhase.Waiting;
    this.phaseTime = 0;
  }

  /** Training helper: replay the current point without changing the score. */
  resetPoint(): void {
    if (this.phase === MatchPhase.MatchOver) return;
    this.startRally();
  }

  /** Drills: no play running, the ball resting on the floor at (x, z). */
  holdPlay(x: number, z: number): void {
    this.endPossession();
    this.phase = MatchPhase.Waiting;
    this.phaseTime = 0;
    this.killBall();
    this.ball.x = x;
    this.ball.y = BALL_RADIUS;
    this.ball.z = z;
  }

  /** Drills: `playerId` serves from their service spot, ball in hand; nobody else moves. */
  startServe(playerId: string): void {
    const server = this.getPlayer(playerId);
    if (!server) return;
    this.endPossession();
    this.phase = MatchPhase.PreServe;
    this.phaseTime = 0;
    this.servingTeam = server.team;
    this.serverId = server.id;
    const side = server.sim.side;
    const pos = servePosition(side, this.spot);
    teleportPlayer(server.sim, pos.x, pos.z, yawTowardNet(side));
    server.sim.serveState = ServeState.Holding;
    this.ball.mode = BallMode.Held;
    this.placeBallInServerHand();
    this.ballVersion++;
  }

  /**
   * Drills: puts the ball in flight from `from` (position and velocity), as if `touchTeam` had
   * already touched it `touchCount` times (NO_TEAM and 0 for a ball nobody played yet).
   */
  launchBall(from: BallLaunch, touchTeam: number, touchCount: number): void {
    this.endPossession();
    this.touchTeam = touchTeam;
    this.touchCount = touchCount;
    this.lastTouchTeam = touchTeam;
    this.phase = MatchPhase.Rally;
    this.phaseTime = 0;
    const ball = this.ball;
    ball.mode = BallMode.Flight;
    ball.x = from.x;
    ball.y = from.y;
    ball.z = from.z;
    ball.vx = from.vx;
    ball.vy = from.vy;
    ball.vz = from.vz;
    ball.pace = 1;
    ball.force = 0;
    this.ballVersion++;
    // Bots plan from the predicted trajectory: it must match the new ball before the next tick.
    predictTrajectory(this.ball, this.trajectory);
  }

  step(): void {
    if (this.paused) return;
    this.tick++;
    this.phaseTime += FIXED_DT;
    this.updatePhase();

    this.bots.update(FIXED_DT);
    for (const player of this.players) this.stepPlayerInputs(player);

    if (this.ball.mode === BallMode.Held) this.placeBallInServerHand();
    else if (this.ball.mode === BallMode.Flight) this.stepBallAndRules();

    if (this.phase === MatchPhase.Rally && this.ball.mode === BallMode.Flight) this.resolveTouches();
    predictTrajectory(this.ball, this.trajectory);
    this.updateTelegraph();
  }

  private updatePhase(): void {
    if (this.drills) return;
    if (this.phase === MatchPhase.Waiting && this.phaseTime >= MATCH_START_DELAY_SECONDS) {
      this.phase = MatchPhase.PreServe;
      this.phaseTime = 0;
    } else if (this.phase === MatchPhase.PointScored && this.phaseTime >= POINT_PAUSE_SECONDS) {
      if (this.winnerTeam !== NO_TEAM) {
        this.phase = MatchPhase.MatchOver;
        this.phaseTime = 0;
      } else {
        this.startRally();
      }
    }
  }

  private stepPlayerInputs(player: EnginePlayer): void {
    if (player.isBot) {
      this.applyInput(player, player.botInput);
      return;
    }
    const queue = player.inputQueue;
    if (queue.length === 0) {
      player.starvedTicks++;
      if (player.starvedTicks > STARVATION_TICKS) {
        this.idleInput.ax = player.sim.aimX;
        this.idleInput.az = player.sim.aimZ;
        this.idleInput.buttons = player.heldButtons;
        this.applyInput(player, this.idleInput);
      }
      return;
    }
    player.starvedTicks = 0;
    const count = queue.length > QUEUE_CATCH_UP_THRESHOLD ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const input = queue.shift();
      if (!input) break;
      this.applyInput(player, input);
      player.ack = input.seq;
      player.heldButtons = input.buttons & CHARGE_BUTTONS;
    }
  }

  private applyInput(player: EnginePlayer, input: PlayerInput): void {
    const events = stepPlayer(player.sim, input, FIXED_DT);
    if (events & PlayerEvent.TossRequest) this.tryToss(player);
  }

  /** Every play starts here: the ball back to normal pace, with no force. */
  private placeBallInServerHand(): void {
    const server = this.getPlayer(this.serverId);
    if (!server) return;
    const s = server.sim;
    this.ball.x = s.x + Math.sin(s.yaw) * 0.35;
    this.ball.y = HELD_BALL_HEIGHT;
    this.ball.z = s.z + Math.cos(s.yaw) * 0.35;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ball.pace = 1;
    this.ball.force = 0;
  }

  private tryToss(player: EnginePlayer): void {
    if (this.phase !== MatchPhase.PreServe || player.id !== this.serverId) return;
    const s = player.sim;
    if (s.serveState !== ServeState.Holding) return;
    const fx = Math.sin(s.yaw);
    const fz = Math.cos(s.yaw);
    this.ball.mode = BallMode.Flight;
    this.ball.x = s.x + fx * 0.45;
    this.ball.y = TOSS_START_HEIGHT;
    this.ball.z = s.z + fz * 0.45;
    this.ball.vx = fx * TOSS_FORWARD_SPEED;
    this.ball.vy = TOSS_UP_SPEED;
    this.ball.vz = fz * TOSS_FORWARD_SPEED;
    s.serveState = ServeState.Tossed;
    this.serveInProgress = true;
    this.phase = MatchPhase.Rally;
    this.phaseTime = 0;
    this.ballVersion++;
  }

  private stepBallAndRules(): void {
    const events = stepBall(this.ball, FIXED_DT);
    if (this.phase !== MatchPhase.Rally) {
      if (events & BallEvent.Ground) this.killBall();
      return;
    }
    if (events & BallEvent.NetHit) this.ballVersion++;
    if (events & BallEvent.CrossedNet) {
      this.touchTeam = NO_TEAM;
      this.touchCount = 0;
      if (events & BallEvent.CrossedOutside) {
        this.awardPoint(otherTeam(this.lastTouchTeamOrServer()), PointReason.AntennaOut);
        return;
      }
    }
    if (events & BallEvent.Ground) this.onBallGrounded();
  }

  private onBallGrounded(): void {
    this.killBall();
    if (this.serveInProgress || this.serveOnOwnSide) {
      this.awardPoint(otherTeam(this.servingTeam), PointReason.ServeFault, this.getPlayer(this.serverId));
      return;
    }
    if (isInsideCourt(this.ball.x, this.ball.z)) {
      const courtOwner = teamOfSide(sideOfZ(this.ball.z));
      this.awardPoint(otherTeam(courtOwner), PointReason.BallIn);
    } else {
      this.awardPoint(otherTeam(this.lastTouchTeamOrServer()), PointReason.BallOut);
    }
  }

  private lastTouchTeamOrServer(): Team {
    return this.lastTouchTeam === NO_TEAM ? this.servingTeam : (this.lastTouchTeam as Team);
  }

  private resolveTouches(): void {
    let best: EnginePlayer | undefined;
    let bestKind: HitKind = HitKind.Bump;
    let bestScore = Number.POSITIVE_INFINITY;
    let bestOverlap = 0;
    const b = this.ball;
    for (const player of this.players) {
      const kind = activeHitKind(player.sim);
      if (kind === -1 || !this.canTouch(player, kind)) continue;
      const overlap = hitZoneOverlap(player.sim, kind, b.x, b.y, b.z);
      if (overlap < 0) continue;
      // Blocks at the net win ties against everything else; otherwise the closest contact wins.
      const score = kind === HitKind.Block ? overlap - 1 : overlap;
      if (score < bestScore) {
        bestScore = score;
        best = player;
        bestKind = kind;
        bestOverlap = overlap;
      }
    }
    if (best) this.applyTouch(best, bestKind, bestOverlap);
  }

  /**
   * Finds an airborne attacker about to spike (ball approaching their spike zone) and simulates
   * that spike with the shared physics, so clients can show where it will land before contact.
   */
  private updateTelegraph(): void {
    const telegraph = this.telegraph;
    telegraph.team = NO_TEAM;
    if (this.phase !== MatchPhase.Rally || this.ball.mode !== BallMode.Flight || this.serveInProgress) return;
    const b = this.ball;
    let attacker: EnginePlayer | undefined;
    let bestDistance = TELEGRAPH_RANGE;
    for (const player of this.players) {
      const sim = player.sim;
      if (sim.grounded || sim.actionHit || sim.action === PlayerAction.Block) continue;
      if (player.id === this.lastToucherId) continue;
      if (this.touchTeam === player.team && this.touchCount >= MAX_TOUCHES) continue;
      if (!this.canTouch(player, HitKind.Spike)) continue;
      const cx = sim.x + Math.sin(sim.yaw) * SPIKE_ZONE.forward;
      const cz = sim.z + Math.cos(sim.yaw) * SPIKE_ZONE.forward;
      const distance = Math.hypot(b.x - cx, b.y - (sim.y + SPIKE_ZONE.up), b.z - cz);
      // Only while the ball is still coming in: once it moves away, the spike is no longer a threat.
      const closing = (cx - b.x) * b.vx + (cz - b.z) * b.vz + (sim.y + SPIKE_ZONE.up - b.y) * b.vy > 0;
      if (distance < bestDistance && (closing || distance < SPIKE_ZONE.radius)) {
        bestDistance = distance;
        attacker = player;
      }
    }
    if (!attacker) return;
    const ball = copyBall(b, this.telegraphBall);
    applyHit(ball, attacker.sim, HitKind.Spike, false, 0);
    const trajectory = predictTrajectory(ball, this.telegraphTrajectory);
    if (!trajectory.landed || sideOfZ(trajectory.landZ) === attacker.sim.side) return;
    telegraph.team = attacker.team;
    telegraph.x = trajectory.landX;
    telegraph.z = trajectory.landZ;
  }

  private canTouch(player: EnginePlayer, kind: HitKind): boolean {
    if (this.serveInProgress) {
      return player.id === this.serverId && (kind === HitKind.Bump || kind === HitKind.Spike);
    }
    const side = player.sim.side;
    if (kind === HitKind.Block) {
      const incoming = this.ball.vz * side > 0;
      return incoming && !this.ballFromServe && Math.abs(this.ball.z) < BLOCK_NET_DISTANCE;
    }
    if (kind === HitKind.Spike && this.ballFromServe && player.team !== this.servingTeam) return false;
    return this.ball.z * side > -OWN_SIDE_TOLERANCE;
  }

  private applyTouch(player: EnginePlayer, kind: HitKind, overlap: number): void {
    const isServe = this.serveInProgress;
    if (isServe) {
      this.serveInProgress = false;
      this.ballFromServe = true;
      player.sim.serveState = ServeState.None;
      this.touchTeam = player.team;
      this.touchCount = 1;
    } else if (this.serveOnOwnSide && player.team === this.servingTeam) {
      // The serve has to cross the net on its own: a teammate (or the server) playing it is a fault.
      this.awardPoint(otherTeam(player.team), PointReason.ServeFault, player);
      return;
    } else if (kind === HitKind.Block) {
      this.touchTeam = player.team;
      this.touchCount = 0;
      this.ballFromServe = false;
    } else {
      if (this.touchTeam !== player.team) {
        this.touchTeam = player.team;
        this.touchCount = 0;
      } else if (this.lastToucherId === player.id && !this.lastTouchWasBlock) {
        this.awardPoint(otherTeam(player.team), PointReason.DoubleTouch, player);
        return;
      }
      this.touchCount++;
      if (this.touchCount > MAX_TOUCHES) {
        this.awardPoint(otherTeam(player.team), PointReason.FourTouches, player);
        return;
      }
      this.ballFromServe = false;
    }

    this.lastToucherId = player.id;
    this.lastTouchTeam = player.team;
    this.lastTouchWasBlock = kind === HitKind.Block;
    player.sim.actionHit = true;
    applyHit(this.ball, player.sim, kind, isServe, overlap);
    this.ballVersion++;
    this.listener.onTouch?.(player, kind, isServe);
  }

  private awardPoint(team: Team, reason: PointReason, culprit?: EnginePlayer): void {
    if (this.phase !== MatchPhase.Rally) return;
    this.lastPointTeam = team;
    this.pointReason = reason;
    this.phase = MatchPhase.PointScored;
    this.phaseTime = 0;
    this.serveInProgress = false;
    for (const p of this.players) p.sim.serveState = ServeState.None;
    if (!this.drills) this.scorePoint(team);
    this.listener.onPoint?.(team, reason, culprit);
  }

  private scorePoint(team: Team): void {
    this.score[team]++;
    if (team !== this.servingTeam) {
      this.rotate(team);
      this.servingTeam = team;
    }
    const other = otherTeam(team);
    if (this.score[team] >= POINTS_TO_WIN && this.score[team] - this.score[other] >= WIN_BY) {
      this.winnerTeam = team;
    }
  }

  /** Stops the ball where it is; it stays visible on the floor until the next rally. */
  private killBall(): void {
    this.ball.mode = BallMode.Dead;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ballVersion++;
  }

  private rotate(team: Team): void {
    for (const p of this.players) {
      if (p.team === team) p.slot = this.layout.rotation[p.slot] ?? p.slot;
    }
  }

  private startRally(): void {
    this.phase = MatchPhase.PreServe;
    this.phaseTime = 0;
    this.endPossession();

    const server = this.players.find((p) => p.team === this.servingTeam && p.slot === this.layout.serverSlot);
    this.serverId = server?.id ?? '';
    for (const p of this.players) {
      const side = p.sim.side;
      const isServer = p === server;
      const pos = isServer ? servePosition(side, this.spot) : formationPosition(this.layout, side, p.slot, this.spot);
      teleportPlayer(p.sim, pos.x, pos.z, yawTowardNet(side));
      p.sim.serveState = isServer ? ServeState.Holding : ServeState.None;
    }
    this.ball.mode = BallMode.Held;
    this.placeBallInServerHand();
    this.ballVersion++;
  }

  /** Clears who touched the ball and any serve, before a new play. */
  private endPossession(): void {
    this.touchTeam = NO_TEAM;
    this.touchCount = 0;
    this.lastToucherId = '';
    this.lastTouchTeam = NO_TEAM;
    this.lastTouchWasBlock = false;
    this.serveInProgress = false;
    this.ballFromServe = false;
    this.serverId = '';
    for (const p of this.players) p.sim.serveState = ServeState.None;
  }
}
