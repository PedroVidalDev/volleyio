import {
  BallMode,
  ClientMessage,
  FIXED_DT,
  MatchPhase,
  PlayerAction,
  ServeState,
  ServerMessage,
  type InputWire,
  type MatchStateView,
  type PlayerView,
} from '@volleyio/shared';

import type { MatchRoom } from '@/colyseus/client';
import { dampFactor } from '@/utils/math';

import { computeAimPoint, computeCameraPose, createCameraPose } from '../camera/cameraRig';
import { InputController } from '../input/InputController';
import { BallPredictor } from '../prediction/BallPredictor';
import { LocalPlayerPredictor } from '../prediction/LocalPlayerPredictor';
import { ServerClock, tickToMs } from '../prediction/ServerClock';
import { SnapshotBuffer, type InterpolatedPose } from '../prediction/SnapshotBuffer';
import { useHudStore, type MatchHudState } from './hudStore';
import type { AimPoint, RenderPlayer, RosterEntry } from './types';

/** Remote players are rendered slightly in the past so there are always two snapshots to blend. */
const INTERP_DELAY_MS = 50;
const MAX_FRAME_DT = 0.25;
const MAX_INPUTS_PER_MESSAGE = 16;
const SPEED_SMOOTHING_RATE = 10;
const HELD_BALL_FORWARD = 0.58;
const HELD_BALL_SIDE = 0.31;
const HELD_BALL_HEIGHT = 1.08;
const STAMINA_HUD_INTERVAL = 1 / 15;
const FPS_SAMPLE_SECONDS = 0.5;
const PING_INTERVAL_SECONDS = 2;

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
    grounded: true,
    holdingBall: false,
    exhausted: false,
  };
}

/**
 * Imperative per-match game loop living outside React: input sampling at a fixed 60Hz,
 * local prediction + reconciliation, remote interpolation and the ball's local physics.
 * React Three Fiber components read the mutable render state it exposes inside useFrame.
 */
export class MatchRuntime {
  readonly input: InputController;
  readonly ball = new BallPredictor();
  readonly aim: AimPoint = { x: 0, z: 5 };
  readonly localRender = { x: 0, y: 0, z: 0 };
  readonly players = new Map<string, RenderPlayer>();
  readonly localId: string;
  /** Diagnostics polled by the HUD (never pushed into React every frame). */
  fps = 0;
  pingMs = 0;

  private readonly predictor = new LocalPlayerPredictor();
  private readonly clock = new ServerClock();
  private readonly buffers = new Map<string, SnapshotBuffer>();
  private readonly pose: InterpolatedPose = { x: 0, y: 0, z: 0, yaw: 0, action: 0 };
  private readonly cameraPose = createCameraPose();
  private readonly moveAxis = { x: 0, z: 0 };
  private readonly outgoing: InputWire[] = [];
  private readonly wirePool: InputWire[] = Array.from({ length: MAX_INPUTS_PER_MESSAGE }, () => [0, 0, 0, 0, 0, 0]);
  private readonly unsubscribers: Array<() => void> = [];
  private accumulator = 0;
  private lastTick = -1;
  private paused = true;
  private cameraInitialized = false;
  private state: MatchStateView | undefined;
  private staminaHudTimer = 0;
  private fpsFrames = 0;
  private fpsTime = 0;
  private pingTimer = 0;

  constructor(
    private readonly room: MatchRoom,
    element: HTMLElement,
  ) {
    this.localId = room.sessionId;
    this.input = new InputController(element);
    room.onStateChange((state) => this.onState(state));
    this.unsubscribers.push(
      room.onMessage(ServerMessage.SelfState, (data: unknown) => {
        this.predictor.reconcile(data, this.accumulator / FIXED_DT);
      }),
    );
    this.unsubscribers.push(this.input.onLockChange((locked) => this.setPaused(!locked)));
    this.room.send(ClientMessage.TrainingPause, true);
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
    const serverNow = this.clock.serverNow(now);

    if (!this.paused && this.predictor.ready) {
      this.accumulator += dt;
      while (this.accumulator >= FIXED_DT) {
        this.accumulator -= FIXED_DT;
        this.stepLocalPlayer();
      }
      this.flushInputs();
    }

    this.updateLocalRender(dt);
    this.updateRemoteRender(serverNow - INTERP_DELAY_MS, dt);
    this.ball.advance(serverNow, dt);
    this.placeHeldBall();
    this.updateStaminaHud(dt);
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

  dispose(): void {
    for (const unsubscribe of this.unsubscribers) unsubscribe();
    this.room.onStateChange.clear();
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
    this.predictor.apply(input);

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
    this.predictor.renderPosition(alpha, dt, this.localRender);
    render.x = this.localRender.x;
    render.y = this.localRender.y;
    render.z = this.localRender.z;
    render.yaw = sim.yaw;
    render.action = sim.action;
    render.actionTime = sim.actionTime;
    render.grounded = sim.grounded;
    render.exhausted = sim.exhausted;
    render.holdingBall = sim.serveState === ServeState.Holding;
    this.smoothSpeed(render, prevX, prevZ, dt);

    if (!this.cameraInitialized) {
      // Start looking across the net from wherever the player spawned.
      this.input.yaw = sim.side < 0 ? 0 : Math.PI;
      this.cameraInitialized = true;
    }
    if (this.paused) {
      computeCameraPose(sim.x, sim.y, sim.z, this.input.yaw, this.input.pitch, this.cameraPose);
      computeAimPoint(this.cameraPose, sim.x, sim.z, this.aim);
    }
  }

  // ------------------------------------------------------------------ remote players & ball

  private updateRemoteRender(renderTime: number, dt: number): void {
    for (const [id, buffer] of this.buffers) {
      const render = this.players.get(id);
      if (!render || !buffer.sample(renderTime, this.pose)) continue;
      const prevX = render.x;
      const prevZ = render.z;
      render.x = this.pose.x;
      render.y = this.pose.y;
      render.z = this.pose.z;
      render.yaw = this.pose.yaw;
      if (this.pose.action !== render.action) {
        render.action = this.pose.action;
        render.actionTime = 0;
      } else {
        render.actionTime += dt;
      }
      render.grounded = this.pose.y < 0.02;
      render.holdingBall = this.isHolding(id);
      this.smoothSpeed(render, prevX, prevZ, dt);
    }
  }

  private isHolding(id: string): boolean {
    const state = this.state;
    return !!state && state.serverId === id && state.phase === MatchPhase.PreServe && state.ball.mode === BallMode.Held;
  }

  private smoothSpeed(render: RenderPlayer, prevX: number, prevZ: number, dt: number): void {
    if (dt <= 0) return;
    const instant = Math.min(Math.hypot(render.x - prevX, render.z - prevZ) / dt, 12);
    render.speed += (instant - render.speed) * dampFactor(SPEED_SMOOTHING_RATE, dt);
  }

  /** While serving, the ball sits in the (rendered) server's right hand instead of the delayed snapshot. */
  private placeHeldBall(): void {
    const state = this.state;
    if (!state || state.ball.mode !== BallMode.Held) return;
    const server = this.players.get(state.serverId);
    if (!server) return;
    const forwardX = Math.sin(server.yaw);
    const forwardZ = Math.cos(server.yaw);
    this.ball.render.x = server.x + forwardX * HELD_BALL_FORWARD - forwardZ * HELD_BALL_SIDE;
    this.ball.render.y = HELD_BALL_HEIGHT;
    this.ball.render.z = server.z + forwardZ * HELD_BALL_FORWARD + forwardX * HELD_BALL_SIDE;
  }

  // ------------------------------------------------------------------ snapshots

  private onState(state: MatchStateView): void {
    this.state = state;
    if (state.tick === this.lastTick) return;
    this.lastTick = state.tick;
    const now = performance.now();
    this.clock.observe(state.tick, now);
    this.syncRoster(state);

    const time = tickToMs(state.tick);
    state.players.forEach((player: PlayerView, id: string) => {
      if (id === this.localId) return;
      this.buffers.get(id)?.push(time, player.x, player.y, player.z, player.yaw, player.action);
    });
    this.ball.onSnapshot(state.ball, state.tick, this.clock.serverNow(now));
    this.syncMatchHud(state);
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
    useHudStore.getState().setRoster(roster);
  }

  private syncMatchHud(state: MatchStateView): void {
    const local = state.players.get(this.localId);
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
      localIsServer: state.serverId === this.localId,
      localServeState: this.predictor.sim.serveState,
    };
    const store = useHudStore.getState();
    const current = store.match;
    let changed = false;
    for (const key of Object.keys(next) as Array<keyof MatchHudState>) {
      if (next[key] !== current[key]) {
        changed = true;
        break;
      }
    }
    if (changed) store.setMatch(next);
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

  private updateStaminaHud(dt: number): void {
    this.staminaHudTimer -= dt;
    if (this.staminaHudTimer > 0 || !this.predictor.ready) return;
    this.staminaHudTimer = STAMINA_HUD_INTERVAL;
    const sim = this.predictor.sim;
    const stamina = Math.round(sim.stamina);
    const store = useHudStore.getState();
    if (store.stamina !== stamina || store.exhausted !== sim.exhausted) store.setStamina(stamina, sim.exhausted);
  }
}
