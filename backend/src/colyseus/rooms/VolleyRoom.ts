import { Room, type Client } from '@colyseus/core';
import {
  ClientMessage,
  RoomMode,
  SERVER_SLOT,
  ServerMessage,
  TEAM_SIZE,
  TICK_RATE,
  Team,
  encodeSelfState,
  encodeTouchEvent,
  isInputBatch,
  type HitKind,
  type JoinOptions,
  type TouchEvent,
} from '@volleyio/shared';

import { BallState, VolleyState } from '../schemas/VolleyState.js';
import { MatchEngine } from '../simulation/MatchEngine.js';
import type { EnginePlayer } from '../simulation/types.js';
import { createPlayerState, syncStateFromEngine } from '../utils/stateSync.js';

/**
 * State patches and self-state go out from the simulation loop every 2 ticks (30Hz), instead of
 * Colyseus' own patch timer: two independent timers drift against each other (badly on Windows'
 * ~15ms timer resolution), producing uneven patches that carry 1–4 ticks each.
 */
const SEND_EVERY_TICKS = 2;
const MAX_NAME_LENGTH = 16;
const BOT_NAMES = ['Ace', 'Spike', 'Dig', 'Block', 'Libero', 'Smash', 'Tip', 'Pancake'];

function sanitizeName(raw: unknown): string {
  const name = typeof raw === 'string' ? raw.trim().slice(0, MAX_NAME_LENGTH) : '';
  return name.length > 0 ? name : 'Você';
}

/**
 * Authoritative 4v4 room. Handles the Colyseus lifecycle and messages only; all game rules
 * live in MatchEngine (60Hz fixed step) and bot decisions in BotAI.
 */
export class VolleyRoom extends Room<{ state: VolleyState }> {
  private readonly engine = new MatchEngine({ onTouch: (player, kind) => this.broadcastTouch(player, kind) });
  private readonly touchEvent: TouchEvent = { tick: 0, kind: 0, team: 0, x: 0, y: 0, z: 0 };
  private ticksSinceSend = 0;

  onCreate(options: JoinOptions): void {
    if (options?.mode !== RoomMode.Training) throw new Error('Only training rooms are available for now.');
    this.maxClients = 1;

    const state = new VolleyState();
    state.ball = new BallState();
    state.mode = options.mode;
    this.state = state;

    this.onMessage(ClientMessage.Input, (client, payload: unknown) => {
      if (isInputBatch(payload)) this.engine.enqueueInputs(client.sessionId, payload);
    });
    this.onMessage(ClientMessage.TrainingPause, (_client, paused: unknown) => {
      this.engine.paused = paused === true;
    });
    this.onMessage(ClientMessage.TrainingResetPoint, () => this.engine.resetPoint());
    this.onMessage(ClientMessage.TrainingRestart, () => this.engine.startMatch());

    this.setFixedTimestep(() => this.update(), TICK_RATE);
    // Must come after setFixedTimestep: with a simulation loop running, null disables the patch timer.
    this.patchRate = null;
  }

  onJoin(client: Client, options: JoinOptions): void {
    const human = this.engine.addPlayer(client.sessionId, sanitizeName(options?.name), Team.A, false, SERVER_SLOT);
    this.state.players.set(human.id, createPlayerState(human));
    this.fillWithBots();
    this.engine.startMatch();
    syncStateFromEngine(this.state, this.engine);
  }

  onLeave(client: Client): void {
    this.state.players.delete(client.sessionId);
  }

  private fillWithBots(): void {
    let botIndex = 0;
    for (const team of [Team.A, Team.B]) {
      const usedSlots = new Set(this.engine.players.filter((p) => p.team === team).map((p) => p.slot));
      for (let slot = 0; slot < TEAM_SIZE; slot++) {
        if (usedSlots.has(slot)) continue;
        const id = `bot-${botIndex}`;
        const bot = this.engine.addPlayer(id, BOT_NAMES[botIndex % BOT_NAMES.length], team, true, slot);
        this.state.players.set(id, createPlayerState(bot));
        botIndex++;
      }
    }
  }

  private update(): void {
    this.engine.step();
    syncStateFromEngine(this.state, this.engine);

    this.ticksSinceSend++;
    if (this.ticksSinceSend < SEND_EVERY_TICKS) return;
    this.ticksSinceSend = 0;
    this.broadcastPatch();
    for (const client of this.clients) {
      const player = this.engine.getPlayer(client.sessionId);
      if (player) client.send(ServerMessage.SelfState, encodeSelfState(player.ack, player.sim));
    }
  }

  private broadcastTouch(player: EnginePlayer, kind: HitKind): void {
    const event = this.touchEvent;
    const ball = this.engine.ball;
    event.tick = this.engine.tick;
    event.kind = kind;
    event.team = player.team;
    event.x = ball.x;
    event.y = ball.y;
    event.z = ball.z;
    this.broadcast(ServerMessage.Touch, encodeTouchEvent(event));
  }
}
