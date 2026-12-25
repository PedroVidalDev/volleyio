import {
  BallMode,
  ChargeKind,
  ClientMessage,
  FIXED_DT,
  HitKind,
  MAX_TOUCHES,
  MatchPhase,
  PlayerAction,
  ServeState,
  ServerMessage,
  isRankResult,
  activeHitKind,
  chargePower,
  decodeTouchEvent,
  type InputWire,
  type MatchStateView,
  type PlayerView,
  type TouchEvent,
  BALL_RADIUS,
  NET_HALF_WIDTH,
  NET_HEIGHT,
  type PlayerSim,
} from '@volleyio/shared';
import { createStore } from 'zustand/vanilla';

import type { MatchRoom } from '@/colyseus/client';
import { dampFactor, lerpAngle } from '@/utils/math';

import { audio } from '../audio/AudioManager';
import type { SoundName } from '../audio/types';
import { computeAimPoint, computeCameraPose, createCameraPose } from '../camera/cameraRig';
import { BurstKind, EffectsSystem } from '../effects/EffectsSystem';
import { InputController } from '../input/InputController';
import { BallPredictor } from '../prediction/BallPredictor';
import { BallTimeBlend } from '../prediction/BallTimeBlend';
import { LocalPlayerPredictor } from '../prediction/LocalPlayerPredictor';
import { ServerClock, tickToMs } from '../prediction/ServerClock';
import { SnapshotBuffer, type InterpolatedPose } from '../prediction/SnapshotBuffer';
import { useHudStore } from './hudStore';
import { MatchHudSync } from './MatchHudSync';
import type { AimPoint, Celebration, LocalCharge, MatchRuntimeOptions, RenderPlayer, RosterEntry } from './types';

const MAX_FRAME_DT = 0.25;
const MAX_INPUTS_PER_MESSAGE = 16;
const SPEED_SMOOTHING_RATE = 10;
/** Above this a position change is a teleport (between points), not movement. */
const MAX_RENDER_SPEED = 14;
/** Display-only turn smoothing: the sim snaps yaw toward the aim, rigs turn quickly but visibly. */
const YAW_SMOOTHING_RATE = 16;
/** Held ball rests on the server's left palm (matches the chibi serve pose in entities/poses.ts). */
const HELD_BALL_FORWARD = 0.58;
const HELD_BALL_LEFT = 0.29;
const HELD_BALL_HEIGHT = 1.22;
/** After a predicted touch, don't predict another one for this long (server confirmation window). */
const LOCAL_TOUCH_COOLDOWN_MS = 250;
const FPS_SAMPLE_SECONDS = 0.5;
const PING_INTERVAL_SECONDS = 2;
const BURST_SOUND: Record<BurstKind, SoundName> = {
  [BurstKind.Bump]: 'bump',
  [BurstKind.Spike]: 'spike',
  [BurstKind.Block]: 'block',
  [BurstKind.Dig]: 'dig',
  [BurstKind.Dust]: 'ground',
};
/** Net sound: the rendered ball sharply loses or reverses its z speed right at the net. */
const NET_SOUND_DISTANCE = 0.5;
const NET_SOUND_MIN_SPEED = 1;
const NET_SOUND_COOLDOWN_MS = 400;

function createRenderPlayer(id: string): RenderPlayer {
  return {
    id,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    action: PlayerAction.None,
    actionTime: 0,
    speed: 0,
    vx: 0,
    vz: 0,
    grounded: true,
    holdingBall: false,
    serving: false,
    exhausted: false,
  };
}

/**
 * Imperative per-match game loop living outside React: input sampling at a fixed 60Hz, local
 * prediction + reconciliation, remote interpolation, the ball timeline and effects.
 * React Three Fiber components read the mutable render state it exposes inside useFrame.
 */
export class MatchRuntime {
  readonly input: InputController;
  readonly ball = new BallPredictor();
  readonly effects = new EffectsSystem();
  readonly aim: AimPoint = { x: 0, z: 5 };
  /** Early warning of where an opposing spike is about to land (from the server's telegraph). */
  readonly telegraph = { active: false, x: 0, z: 0 };
  readonly celebration: Celebration = { team: -1, time: 0, serial: 0 };
  readonly localRender = { x: 0, y: 0, z: 0 };
  readonly localCharge: LocalCharge = { active: false, power: 0 };
  readonly players = new Map<string, RenderPlayer>();
  /** Who is in the match: changes only on join/leave, so rigs re-render only then. */
  readonly roster = createStore<RosterEntry[]>(() => []);
  readonly localId: string;
  /** Diagnostics polled by the HUD (never pushed into React every frame). */
  fps = 0;
  pingMs = 0;

  private readonly predictor = new LocalPlayerPredictor();
  private readonly clock = new ServerClock();
  private readonly ballBlend = new BallTimeBlend();
  private readonly hud = new MatchHudSync();
  private readonly buffers = new Map<string, SnapshotBuffer>();
  private readonly pose: InterpolatedPose = { x: 0, y: 0, z: 0, yaw: 0, action: 0 };
  private readonly cameraPose = createCameraPose();
  private readonly moveAxis = { x: 0, z: 0 };
  private readonly heldAnchor = { x: 0, y: 0, z: 0 };
  private readonly touchEvent: TouchEvent = { tick: 0, kind: HitKind.Bump, team: 0, x: 0, y: 0, z: 0 };
  private readonly outgoing: InputWire[] = [];
  private readonly wirePool: InputWire[] = Array.from({ length: MAX_INPUTS_PER_MESSAGE }, () => [0, 0, 0, 0, 0, 0]);
  private readonly unsubscribers: Array<() => void> = [];
  private accumulator = 0;
  private lastTick = -1;
  private paused = true;
  private cameraInitialized = false;
  private state: MatchStateView | undefined;
  private lastLocalTouchMs = Number.NEGATIVE_INFINITY;
  private previousBallMode: BallMode = BallMode.Held;
  private fpsFrames = 0;
  private fpsTime = 0;
  private pingTimer = 0;
  private lastPhase = -1;
  /** Ball-timeline moment of the point being celebrated: rigs, confetti and jingle wait for it. */
  private celebrationStartMs = 0;
  private pointSoundPending = false;
  private prevBallZ = 0;
  private prevBallVz = 0;
  private lastNetSoundMs = Number.NEGATIVE_INFINITY;
  private readonly handleState = (state: MatchStateView) => this.onState(state);

  /** Watching without a player of its own (lobby showcase): no input, HUD or spike warning. */
  private readonly spectator: boolean;

  constructor(
    private readonly room: MatchRoom,
    element: HTMLElement,
    options: MatchRuntimeOptions = {},
  ) {
    this.localId = room.sessionId;
    this.spectator = options.spectator ?? false;
    this.input = new InputController(element);
    room.onStateChange(this.handleState);
    this.unsubscribers.push(
      room.onMessage(ServerMessage.SelfState, (data: unknown) => {
        const serverNow = this.clock.serverNow(performance.now());
        this.predictor.reconcile(data, this.accumulator / FIXED_DT, serverNow);
      }),
      room.onMessage(ServerMessage.Touch, (data: unknown) => {
        if (decodeTouchEvent(data, this.touchEvent)) this.effects.queueServerTouch(this.touchEvent);
      }),
      room.onMessage(ServerMessage.RankResult, (data: unknown) => {
        if (isRankResult(data)) useHudStore.getState().setRankResult(data);
      }),
      this.input.onLockChange((locked) => this.setPaused(!locked)),
    );
    if (!this.spectator) {
      this.room.send(ClientMessage.TrainingPause, true);
      this.effects.onBurst = (kind) => audio.play(BURST_SOUND[kind]);
    }
  }

  get yaw(): number {
    return this.input.yaw;
  }

  get pitch(): number {
    return this.input.pitch;
  }

  /** Called once per rendered frame (before any scene component reads render state). */
  update(frameDt: number): void {
    const dt = Math.min(frameDt, MAX_FRAME_DT);
    const now = performance.now();
    this.clock.update(now);

    if (!this.paused && this.predictor.ready) {
      this.accumulator += dt;
      while (this.accumulator >= FIXED_DT) {
        this.accumulator -= FIXED_DT;
        this.stepLocalPlayer();
      }
      this.flushInputs();
    }

    const serverNow = this.clock.serverNow(now);
    const interpTime = serverNow - this.clock.interpDelayMs;
    this.updateLocalRender(dt);
    this.updateRemoteRender(interpTime, dt);
    this.updateBall(interpTime, serverNow, dt);
    this.effects.update(dt, this.ball.renderTimeMs);
    this.updateCelebrationTime();
    if (this.predictor.ready) this.hud.syncStamina(dt, this.predictor.sim);
    this.updateDiagnostics(frameDt);
  }

  setPaused(paused: boolean): void {
    if (this.paused === paused) return;
    this.paused = paused;
    this.accumulator = 0;
    this.room.send(ClientMessage.TrainingPause, paused);
    useHudStore.getState().setPaused(paused);
  }

  resetPoint(): void {
    this.room.send(ClientMessage.TrainingResetPoint);
  }

  restartMatch(): void {
    this.room.send(ClientMessage.TrainingRestart);
  }

  /** Tutorial: the current step counts as done. */
  skipTutorialStep(): void {
    this.room.send(ClientMessage.TutorialSkip);
  }

  /** Private rooms: the host starts another match once one is over. */
  requestRematch(): void {
    this.room.send(ClientMessage.RoomStart);
  }

  dispose(): void {
    for (const unsubscribe of this.unsubscribers) unsubscribe();
    this.room.onStateChange.remove(this.handleState);
    this.effects.onBurst = null;
    this.input.dispose();
  }

  // ------------------------------------------------------------------ local player

  private stepLocalPlayer(): void {
    const sim = this.predictor.sim;
    const input = this.predictor.nextInput();
    const yaw = this.input.yaw;
    this.input.moveAxis(this.moveAxis);
    const forwardX = Math.sin(yaw);
    const forwardZ = Math.cos(yaw);
    let mx = forwardX * this.moveAxis.z - forwardZ * this.moveAxis.x;
    let mz = forwardZ * this.moveAxis.z + forwardX * this.moveAxis.x;
    const length = Math.hypot(mx, mz);
    if (length > 1) {
      mx /= length;
      mz /= length;
    }
    computeCameraPose(sim.x, sim.y, sim.z, yaw, this.input.pitch, this.cameraPose);
    computeAimPoint(this.cameraPose, sim.x, sim.z, this.aim);
    input.mx = mx;
    input.mz = mz;
    input.ax = this.aim.x;
    input.az = this.aim.z;
    input.buttons = this.input.consumeButtons();
    const servingBeforeStep = sim.serveState === ServeState.Tossed;
    this.predictor.apply(input);
    this.predictLocalTouch(input.seq, servingBeforeStep);

    if (this.outgoing.length < MAX_INPUTS_PER_MESSAGE) {
      const wire = this.wirePool[this.outgoing.length];
      wire[0] = input.seq;
      wire[1] = input.mx;
      wire[2] = input.mz;
      wire[3] = input.ax;
      wire[4] = input.az;
      wire[5] = input.buttons;
      this.outgoing.push(wire);
    }
  }

  /** Mirrors the server's touch rules for the local player so their own touches react instantly. */
  private predictLocalTouch(seq: number, serving: boolean): void {
    const state = this.state;
    const sim = this.predictor.sim;
    if (!state || state.phase !== MatchPhase.Rally || !this.predictor.timingReady) return;
    const kind = activeHitKind(sim);
    if (kind === -1 || kind === HitKind.Block) return;
    const timeMs = this.predictor.timeOfSeq(seq);
    if (timeMs - this.lastLocalTouchMs < LOCAL_TOUCH_COOLDOWN_MS) return;

    const local = state.players.get(this.localId);
    if (!local) return;
    const isServe = serving && state.serveInProgress && state.serverId === this.localId;
    if (state.serveInProgress && !isServe) return;
    if (kind === HitKind.Spike && state.ballFromServe && local.team !== state.servingTeam) return;
    if (!isServe && state.touchTeam === local.team) {
      if (state.lastToucherId === this.localId || state.touchCount >= MAX_TOUCHES) return;
    }
    if (!this.ball.predictLocalHit(timeMs, sim, kind, isServe)) return;
    sim.actionHit = true;
    this.lastLocalTouchMs = timeMs;
    const p = this.ball.localHitPoint;
    this.effects.spawnLocalTouch(kind, local.team, timeMs, p.x, p.y, p.z);
  }

  private flushInputs(): void {
    if (this.outgoing.length === 0) return;
    this.room.send(ClientMessage.Input, this.outgoing);
    this.outgoing.length = 0;
  }

  private updateLocalRender(dt: number): void {
    const render = this.players.get(this.localId);
    if (!render || !this.predictor.ready) return;
    const sim = this.predictor.sim;
    const alpha = this.paused ? 1 : this.accumulator / FIXED_DT;
    const prevX = render.x;
    const prevZ = render.z;
    this.playLocalSounds(render, sim);
    this.predictor.renderPosition(alpha, dt, this.localRender);
    render.x = this.localRender.x;
    render.y = this.localRender.y;
    render.z = this.localRender.z;
    render.yaw = lerpAngle(render.yaw, sim.yaw, dampFactor(YAW_SMOOTHING_RATE * 1.5, dt));
    render.action = sim.action;
    render.actionTime = sim.actionTime;
    render.grounded = sim.grounded;
    render.exhausted = sim.exhausted;
    render.holdingBall = sim.serveState === ServeState.Holding;
    render.serving = sim.serveState !== ServeState.None;
    this.smoothSpeed(render, prevX, prevZ, dt);
    this.localCharge.active = sim.charge !== ChargeKind.None;
    if (this.localCharge.active) this.localCharge.power = chargePower(sim);

    if (!this.cameraInitialized) {
      // Start looking across the net from wherever the player spawned.
      this.input.yaw = sim.side < 0 ? 0 : Math.PI;
      render.yaw = this.input.yaw;
      this.cameraInitialized = true;
    }
    if (this.paused) {
      computeCameraPose(sim.x, sim.y, sim.z, this.input.yaw, this.input.pitch, this.cameraPose);
      computeAimPoint(this.cameraPose, sim.x, sim.z, this.aim);
    }
  }

  /** Jump, dive, serve toss and exhaustion cues for the local player (compares with last frame). */
  private playLocalSounds(render: RenderPlayer, sim: PlayerSim): void {
    if (render.grounded && !sim.grounded) audio.play('jump');
    if (sim.action === PlayerAction.Dive && render.action !== PlayerAction.Dive) audio.play('dive');
    if (render.holdingBall && sim.serveState === ServeState.Tossed) audio.play('serve');
    if (sim.exhausted && !render.exhausted) audio.play('stamina');
  }

  // ------------------------------------------------------------------ remote players & ball

  private updateRemoteRender(renderTime: number, dt: number): void {
    const state = this.state;
    for (const [id, buffer] of this.buffers) {
      const render = this.players.get(id);
      if (!render || !buffer.sample(renderTime, this.pose)) continue;
      const prevX = render.x;
      const prevZ = render.z;
      render.x = this.pose.x;
      render.y = this.pose.y;
      render.z = this.pose.z;
      render.yaw = lerpAngle(render.yaw, this.pose.yaw, dampFactor(YAW_SMOOTHING_RATE, dt));
      if (this.pose.action !== render.action) {
        render.action = this.pose.action;
        render.actionTime = 0;
      } else {
        render.actionTime += dt;
      }
      render.grounded = this.pose.y < 0.02;
      const isServer = !!state && state.serverId === id;
      render.holdingBall = isServer && state.phase === MatchPhase.PreServe && state.ball.mode === BallMode.Held;
      render.serving = isServer && (render.holdingBall || state.serveInProgress);
      this.smoothSpeed(render, prevX, prevZ, dt);
    }
  }

  private smoothSpeed(render: RenderPlayer, prevX: number, prevZ: number, dt: number): void {
    if (dt <= 0) return;
    let vx = (render.x - prevX) / dt;
    let vz = (render.z - prevZ) / dt;
    const instant = Math.hypot(vx, vz);
    if (instant > MAX_RENDER_SPEED) {
      // Repositioning between points is a teleport, not running.
      vx = 0;
      vz = 0;
    }
    const k = dampFactor(SPEED_SMOOTHING_RATE, dt);
    render.vx += (vx - render.vx) * k;
    render.vz += (vz - render.vz) * k;
    render.speed = Math.hypot(render.vx, render.vz);
  }

  private updateBall(interpTime: number, serverNow: number, dt: number): void {
    const state = this.state;
    const local = this.players.get(this.localId);
    const presentTime = this.predictor.timingReady
      ? this.predictor.presentTimeMs(this.paused ? 1 : this.accumulator / FIXED_DT)
      : serverNow;
    const b = this.ball.render;
    const distance = local ? Math.hypot(b.x - local.x, b.z - local.z) : Number.POSITIVE_INFINITY;
    const localServing = !!state && state.serverId === this.localId && state.serveInProgress;
    const ballTime = this.ballBlend.resolve(interpTime, presentTime, distance, localServing, dt);

    const server = state ? this.players.get(state.serverId) : undefined;
    let anchor: { x: number; y: number; z: number } | null = null;
    if (server) {
      const forwardX = Math.sin(server.yaw);
      const forwardZ = Math.cos(server.yaw);
      // The rig's left side is local +X, i.e. (cos yaw, -sin yaw) in world space.
      this.heldAnchor.x = server.x + forwardX * HELD_BALL_FORWARD + forwardZ * HELD_BALL_LEFT;
      this.heldAnchor.y = server.y + HELD_BALL_HEIGHT;
      this.heldAnchor.z = server.z + forwardZ * HELD_BALL_FORWARD - forwardX * HELD_BALL_LEFT;
      anchor = this.heldAnchor;
    }
    this.ball.update(ballTime, dt, anchor);

    if (this.previousBallMode === BallMode.Flight && this.ball.mode === BallMode.Dead) {
      this.effects.spawnDust(b.x, b.z);
    }
    this.previousBallMode = this.ball.mode;
    if (!this.spectator) this.detectNetHit(dt);
  }

  private detectNetHit(dt: number): void {
    const b = this.ball.render;
    if (this.ball.mode !== BallMode.Flight || dt <= 0) {
      this.prevBallZ = b.z;
      this.prevBallVz = 0;
      return;
    }
    const vz = (b.z - this.prevBallZ) / dt;
    const atNet =
      Math.abs(b.z) < NET_SOUND_DISTANCE && b.y < NET_HEIGHT + BALL_RADIUS && Math.abs(b.x) < NET_HALF_WIDTH;
    const stopped = vz * this.prevBallVz < 0 || Math.abs(vz) < Math.abs(this.prevBallVz) * 0.5;
    const now = performance.now();
    if (
      atNet &&
      stopped &&
      Math.abs(this.prevBallVz) > NET_SOUND_MIN_SPEED &&
      now - this.lastNetSoundMs > NET_SOUND_COOLDOWN_MS
    ) {
      this.lastNetSoundMs = now;
      audio.play('net');
    }
    this.prevBallZ = b.z;
    this.prevBallVz = vz;
  }

  // ------------------------------------------------------------------ snapshots

  private onState(state: MatchStateView): void {
    this.state = state;
    if (state.tick === this.lastTick) return;
    this.lastTick = state.tick;
    this.clock.observe(state.tick, performance.now());
    this.syncRoster(state);
    if (state.phase !== this.lastPhase) {
      if (!this.spectator && this.lastPhase !== -1) this.playPhaseSounds(state);
      this.updateCelebration(state);
      this.lastPhase = state.phase;
    }

    const time = tickToMs(state.tick);
    state.players.forEach((player: PlayerView, id: string) => {
      if (id === this.localId) return;
      this.buffers.get(id)?.push(time, player.x, player.y, player.z, player.yaw, player.action);
    });
    this.ball.push(state.ball, state.tick);
    const localTeam = state.players.get(this.localId)?.team;
    this.telegraph.active = !this.spectator && state.telegraphTeam >= 0 && state.telegraphTeam !== localTeam;
    this.telegraph.x = state.telegraphX;
    this.telegraph.z = state.telegraphZ;
    if (!this.spectator) this.hud.syncMatch(state, this.localId, this.predictor.sim.serveState);
  }

  /** Whistles and jingles, delayed by the interpolation so they match the rendered ball. */
  private playPhaseSounds(state: MatchStateView): void {
    const delay = this.clock.interpDelayMs / 1000;
    const localTeam = state.players.get(this.localId)?.team;
    if (state.phase === MatchPhase.PreServe) audio.play('whistleShort', 1, delay);
    else if (state.phase === MatchPhase.PointScored) this.pointSoundPending = true;
    else if (state.phase === MatchPhase.MatchOver) {
      audio.play(state.winnerTeam === localTeam ? 'victory' : 'defeat', 1, delay);
    }
  }

  /** The scoring team celebrates the point (the winner keeps celebrating once the match is over). */
  private updateCelebration(state: MatchStateView): void {
    let team = -1;
    if (state.phase === MatchPhase.PointScored) team = state.lastPointTeam;
    else if (state.phase === MatchPhase.MatchOver) team = state.winnerTeam;
    if (team === this.celebration.team) return;
    this.celebration.team = team;
    if (team < 0) {
      this.pointSoundPending = false;
      return;
    }
    // The point is decided at this tick, the same tick the ball dies in the snapshot timeline.
    this.celebrationStartMs = tickToMs(state.tick);
    this.celebration.serial++;
    this.updateCelebrationTime();
  }

  /**
   * Celebration time follows the rendered ball, not the clock: it turns positive exactly when the
   * ball lands on screen, wherever the ball's render time sits between interpolated and present.
   */
  private updateCelebrationTime(): void {
    if (this.celebration.team < 0) return;
    this.celebration.time = (this.ball.renderTimeMs - this.celebrationStartMs) / 1000;
    if (!this.pointSoundPending || this.celebration.time < 0) return;
    this.pointSoundPending = false;
    const localTeam = this.state?.players.get(this.localId)?.team;
    audio.play('whistle');
    audio.play(this.celebration.team === localTeam ? 'pointWon' : 'pointLost', 1, 0.45);
  }

  private syncRoster(state: MatchStateView): void {
    if (state.players.size === this.players.size) return;
    const roster: RosterEntry[] = [];
    state.players.forEach((player: PlayerView, id: string) => {
      roster.push({ id, name: player.name, team: player.team, isBot: player.isBot, isLocal: id === this.localId });
      if (!this.players.has(id)) {
        const render = createRenderPlayer(id);
        render.x = player.x;
        render.z = player.z;
        render.yaw = player.yaw;
        this.players.set(id, render);
        if (id !== this.localId) this.buffers.set(id, new SnapshotBuffer());
      }
    });
    for (const id of [...this.players.keys()]) {
      if (state.players.get(id)) continue;
      this.players.delete(id);
      this.buffers.delete(id);
    }
    this.roster.setState(roster, true);
  }

  private updateDiagnostics(frameDt: number): void {
    this.fpsFrames++;
    this.fpsTime += frameDt;
    if (this.fpsTime >= FPS_SAMPLE_SECONDS) {
      this.fps = Math.round(this.fpsFrames / this.fpsTime);
      this.fpsFrames = 0;
      this.fpsTime = 0;
    }
    this.pingTimer -= frameDt;
    if (this.pingTimer <= 0) {
      this.pingTimer = PING_INTERVAL_SECONDS;
      this.room.ping((ms) => {
        this.pingMs = ms;
      });
    }
  }
}
