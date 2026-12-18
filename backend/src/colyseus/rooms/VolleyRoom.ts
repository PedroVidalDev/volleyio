import { Room, ServerError, type AuthContext, type Client } from '@colyseus/core';
import {
  ClientMessage,
  DEFAULT_TEAM_SIZE,
  MAX_TEAM_SIZE,
  MatchPhase,
  RoomMode,
  ServerMessage,
  TEAM_LAYOUTS,
  TICK_RATE,
  Team,
  encodeSelfState,
  encodeTouchEvent,
  isInputBatch,
  isTeamSize,
  type HitKind,
  type JoinOptions,
  type TeamSize,
  type TouchEvent,
} from '@volleyio/shared';
import { container } from 'tsyringe';

import { AuthService } from '../../auth/services/auth.service.js';
import type { PlayerIdentity } from '../../auth/types.js';
import { RankService } from '../../rank/services/rank.service.js';
import { BallState, VolleyState } from '../schemas/VolleyState.js';
import { MatchEngine } from '../simulation/MatchEngine.js';
import { MatchStats } from '../simulation/MatchStats.js';
import { TutorialDirector } from '../simulation/TutorialDirector.js';
import type { EnginePlayer } from '../simulation/types.js';
import { PlayerActivity } from '../social/PlayerActivity.js';
import { generateRoomCode } from '../utils/roomCode.js';
import { createPlayerState, syncStateFromEngine, syncTutorialState } from '../utils/stateSync.js';

/**
 * State patches and self-state go out from the simulation loop every 2 ticks (30Hz), instead of
 * Colyseus' own patch timer: two independent timers drift against each other (badly on Windows'
 * ~15ms timer resolution), producing uneven patches that carry 1–4 ticks each.
 */
const SEND_EVERY_TICKS = 2;
const PRIVATE_MAX_CLIENTS = MAX_TEAM_SIZE * 2;
const SHOWCASE_MAX_CLIENTS = 200;
/** Each showcase runs a full bots match and anyone may open one: cap them so nobody can spawn them without limit. */
const MAX_SHOWCASE_ROOMS = 4;
/** The lobby showcase starts a new match this long after one ends. */
const SHOWCASE_RESTART_SECONDS = 6;
/** Quick match: players who have not joined by then are replaced by bots. */
const PUBLIC_JOIN_TIMEOUT_MS = 12_000;
/** The tutorial seats one opponent; in the 2v2 layout every slot is in the front row, so it attacks. */
const TUTORIAL_TEAM_SIZE: TeamSize = 2;
const BOT_NAMES = ['Ace', 'Spike', 'Dig', 'Block', 'Libero', 'Smash', 'Tip', 'Pancake'];
const ROOM_MODES: readonly string[] = Object.values(RoomMode);

/** The showcase is always 4v4 and the tutorial 2v2; the other modes take the requested format. */
function roomTeamSize(mode: RoomMode, requested: unknown): TeamSize {
  if (mode === RoomMode.Tutorial) return TUTORIAL_TEAM_SIZE;
  return mode !== RoomMode.Showcase && isTeamSize(requested) ? requested : DEFAULT_TEAM_SIZE;
}

/** Who may join a quick-match room, and on which team (decided by the social room's matchmaker). */
export interface PublicSeat {
  userId: string;
  team: Team;
}

/** Access codes of the private rooms currently open (kept unique across rooms). */
const codesInUse = new Set<string>();
let showcaseRooms = 0;

/** Logged-out visitors may only watch the showcase (the login page shows it as a live preview). */
const SPECTATOR_AUTH = { spectator: true } as const;
type RoomAuth = PlayerIdentity | typeof SPECTATOR_AUTH;
const INVALID_SESSION_MESSAGE = 'Sessão inválida ou expirada. Entre novamente.';

function requestedMode(options: unknown): unknown {
  return typeof options === 'object' && options !== null ? (options as JoinOptions).mode : undefined;
}

/**
 * Authoritative 2v2/3v3/4v4 room in one of five modes:
 * - Training: one human + bots vs bots, starts at once, can be paused.
 * - Tutorial: one human alone on the court, playing the drills of a TutorialDirector. Pausable.
 * - Private: joined by code; humans pick teams in a waiting phase until the host starts, then
 *   bots fill the empty slots (and take over players who leave mid-match).
 * - Public (quick match): created by the matchmaker for the players it found; only they can join,
 *   on the team they were given. Starts when all of them joined (or after a timeout, with bots).
 *   Ranked when no guest plays it: at the end every human gets PDL from the result and their stats,
 *   and leaving is a loss. With a guest it is friendly: nobody wins or loses PDL.
 * - Showcase: bots only, watched by the lobby and the login page (logged out too) as a live background.
 * Guests (players without an account) play every mode; only ranked quick matches leave them out.
 * Handles the Colyseus lifecycle and messages only: game rules live in MatchEngine and BotAI.
 */
export class VolleyRoom extends Room<{ state: VolleyState }> {
  private readonly stats = new MatchStats();
  private readonly engine = new MatchEngine({
    onTouch: (player, kind, isServe) => {
      this.stats.onTouch(player, kind, isServe);
      this.broadcastTouch(player, kind);
      this.tutorial?.onTouch(player, kind, isServe);
    },
    onPoint: (team, reason, culprit) => {
      this.stats.onPoint(team, reason, this.engine.players, culprit);
      this.tutorial?.onPoint(team);
    },
  });
  /** Tutorial mode, once its player is seated. */
  private tutorial?: TutorialDirector;
  private readonly touchEvent: TouchEvent = { tick: 0, kind: 0, team: 0, x: 0, y: 0, z: 0 };
  private mode: RoomMode = RoomMode.Training;
  private ticksSinceSend = 0;
  private botCount = 0;
  private readonly expectedSeats = new Map<string, Team>();
  private countedAsShowcase = false;
  /** Ranked quick match: account behind each human still playing (session id -> user id). */
  private readonly rankedUsers = new Map<string, string>();
  private rankRecorded = false;
  private readonly activity = container.resolve(PlayerActivity);
  /** Humans seated here (session id -> player id), reported to PlayerActivity until they leave. */
  private readonly seated = new Map<string, string>();

  /**
   * Every join must carry a valid session JWT, of an account or a guest (the player's name comes
   * from it), except a spectator asking for the showcase. Join options are client-controlled, so
   * onJoin turns spectators away from every other mode.
   */
  static async onAuth(token: string, options: unknown, _context: AuthContext): Promise<RoomAuth> {
    const player = token ? await container.resolve(AuthService).verifyPlayer(token) : undefined;
    if (player) return player;
    if (requestedMode(options) === RoomMode.Showcase) return SPECTATOR_AUTH;
    throw new ServerError(401, INVALID_SESSION_MESSAGE);
  }

  onCreate(options: JoinOptions): void {
    const mode = options?.mode;
    if (!ROOM_MODES.includes(mode)) throw new ServerError(400, 'Esse modo de jogo não está disponível agora.');
    this.mode = mode;

    const state = new VolleyState();
    state.ball = new BallState();
    state.mode = mode;
    state.code = '';
    state.hostId = '';
    state.started = false;
    state.ranked = false;
    state.tutorialStep = 0;
    state.tutorialStepDone = false;
    state.tutorialMiss = 0;
    this.state = state;
    const teamSize = roomTeamSize(mode, options.teamSize);
    this.setTeamSize(teamSize);
    // Schema fields have no defaults: fill tick, phase, scores... before anyone can see the state
    // (quick-match players watch the court before the match starts).
    syncStateFromEngine(state, this.engine);

    if (mode === RoomMode.Training || mode === RoomMode.Tutorial) {
      this.maxClients = 1;
      void this.setPrivate(true);
    } else if (mode === RoomMode.Private) {
      this.maxClients = PRIVATE_MAX_CLIENTS;
      state.code = generateRoomCode(codesInUse);
      codesInUse.add(state.code);
      // The code doubles as the room id, so friends join with client.joinById(code).
      this.roomId = state.code;
      void this.setPrivate(true);
    } else if (mode === RoomMode.Public) {
      this.maxClients = teamSize * 2;
      void this.setPrivate(true);
    } else {
      if (showcaseRooms >= MAX_SHOWCASE_ROOMS)
        throw new ServerError(503, 'Muitas partidas abertas agora. Tente de novo em instantes.');
      showcaseRooms++;
      this.countedAsShowcase = true;
      this.maxClients = SHOWCASE_MAX_CLIENTS;
      this.fillWithBots();
      this.startMatch();
    }

    this.registerMessages();
    this.setFixedTimestep(() => this.update(), TICK_RATE);
    // Must come after setFixedTimestep: with a simulation loop running, null disables the patch timer.
    this.patchRate = null;
  }

  onJoin(client: Client): void {
    if (this.mode === RoomMode.Showcase) return;
    const auth = client.auth as RoomAuth;
    if (!('id' in auth)) throw new ServerError(401, INVALID_SESSION_MESSAGE);
    const alreadyIn = this.clients.some(
      (other) => other !== client && (other.auth as PlayerIdentity | undefined)?.id === auth.id,
    );
    if (alreadyIn) throw new ServerError(409, 'Você já está nesta sala.');

    this.seatPlayer(client.sessionId, auth);
    // In a match: quick-match searches stop counting on this player until they leave.
    this.seated.set(client.sessionId, auth.id);
    this.activity.enter(auth.id);
  }

  onLeave(client: Client): void {
    const id = client.sessionId;
    // Colyseus calls onLeave after a failed onJoin too: only players actually seated were reported.
    const playerId = this.seated.get(id);
    if (playerId !== undefined) {
      this.seated.delete(id);
      this.activity.leave(playerId);
    }
    if (this.mode === RoomMode.Training || this.mode === RoomMode.Tutorial || this.mode === RoomMode.Showcase) {
      this.tutorial = undefined;
      this.engine.removePlayer(id);
      this.state.players.delete(id);
      return;
    }
    if (this.state.started) {
      if (this.mode === RoomMode.Public) this.recordAbandon(id);
      // Mid-match: a bot takes over so the 4v4 keeps going.
      const player = this.engine.getPlayer(id);
      const view = this.state.players.get(id);
      if (player) player.isBot = true;
      if (view) view.isBot = true;
    } else {
      this.engine.removePlayer(id);
      this.state.players.delete(id);
      if (this.mode === RoomMode.Public) {
        this.rankedUsers.delete(id);
        this.expectedSeats.delete((client.auth as PlayerIdentity).id);
        this.startPublicMatchWhenEveryoneIsIn();
      }
    }
    if (this.state.hostId === id)
      this.state.hostId = this.clients.find((other) => other.sessionId !== id)?.sessionId ?? '';
  }

  onDispose(): void {
    codesInUse.delete(this.state.code);
    if (this.countedAsShowcase) showcaseRooms--;
    for (const playerId of this.seated.values()) this.activity.leave(playerId);
    this.seated.clear();
  }

  /**
   * Called by the social room (matchMaker.remoteRoomCall) right after creating a quick match.
   * `ranked` is false when a guest was found for it: a friendly match, worth no PDL.
   */
  expectPlayers(seats: PublicSeat[], ranked: boolean): void {
    if (this.mode !== RoomMode.Public) return;
    this.state.ranked = ranked;
    for (const seat of seats) this.expectedSeats.set(seat.userId, seat.team);
    this.clock.setTimeout(() => this.startPublicMatch(), PUBLIC_JOIN_TIMEOUT_MS);
  }

  private seatPlayer(sessionId: string, player: PlayerIdentity): void {
    if (this.mode === RoomMode.Training) {
      this.addHuman(sessionId, player.name, Team.A, this.engine.layout.serverSlot);
      this.fillWithBots();
      this.startMatch();
      return;
    }

    if (this.mode === RoomMode.Tutorial) {
      this.addHuman(sessionId, player.name, Team.A, 0);
      const attacker = this.addBot(Team.B, 0);
      this.tutorial = new TutorialDirector(this.engine, sessionId, attacker.id);
      this.tutorial.start();
      this.state.started = true;
      return;
    }

    if (this.mode === RoomMode.Public) {
      const seat = this.expectedSeats.get(player.id);
      if (seat === undefined || this.state.started) throw new ServerError(403, 'Essa partida já começou ou não é sua.');
      this.addHuman(sessionId, player.name, seat, this.freeSlot(seat) ?? 0);
      if (this.state.ranked && !player.guest) this.rankedUsers.set(sessionId, player.id);
      this.startPublicMatchWhenEveryoneIsIn();
      return;
    }

    const team = this.teamWithMoreRoom();
    const slot = this.freeSlot(team);
    if (this.state.started || slot === undefined)
      throw new ServerError(403, 'A partida já começou ou a sala está cheia.');
    this.addHuman(sessionId, player.name, team, slot);
    if (!this.state.hostId) this.state.hostId = sessionId;
  }

  private startPublicMatchWhenEveryoneIsIn(): void {
    const humans = this.engine.players.filter((p) => !p.isBot).length;
    if (humans > 0 && humans >= this.expectedSeats.size) this.startPublicMatch();
  }

  private startPublicMatch(): void {
    if (this.state.started) return;
    if (!this.engine.players.some((p) => !p.isBot)) {
      // Nobody showed up: close the room.
      void this.disconnect();
      return;
    }
    this.fillWithBots();
    this.startMatch();
    void this.lock();
  }

  private registerMessages(): void {
    this.onMessage(ClientMessage.Input, (client, payload: unknown) => {
      if (isInputBatch(payload)) this.engine.enqueueInputs(client.sessionId, payload);
    });
    this.onMessage(ClientMessage.TrainingPause, (_client, paused: unknown) => {
      if (this.mode === RoomMode.Training || this.mode === RoomMode.Tutorial) this.engine.paused = paused === true;
    });
    this.onMessage(ClientMessage.TutorialSkip, () => this.tutorial?.skip());
    this.onMessage(ClientMessage.TrainingResetPoint, () => {
      if (this.mode === RoomMode.Training) this.engine.resetPoint();
    });
    this.onMessage(ClientMessage.TrainingRestart, () => {
      if (this.mode === RoomMode.Training) this.engine.startMatch();
    });
    this.onMessage(ClientMessage.RoomSwitchTeam, (client) => this.switchTeam(client.sessionId));
    this.onMessage(ClientMessage.RoomSetTeamSize, (client, size: unknown) => {
      const canChange = this.mode === RoomMode.Private && !this.state.started && client.sessionId === this.state.hostId;
      if (canChange && isTeamSize(size)) this.changeTeamSize(size);
    });
    this.onMessage(ClientMessage.RoomStart, (client) => {
      if (this.mode !== RoomMode.Private || client.sessionId !== this.state.hostId) return;
      if (!this.state.started) {
        this.fillWithBots();
        this.startMatch();
        void this.lock();
      } else if (this.engine.phase === MatchPhase.MatchOver) {
        this.engine.startMatch();
      }
    });
  }

  private switchTeam(id: string): void {
    const player = this.engine.getPlayer(id);
    if (this.mode !== RoomMode.Private || this.state.started || !player) return;
    const team = player.team === Team.A ? Team.B : Team.A;
    const slot = this.freeSlot(team);
    if (slot === undefined) return;
    this.engine.removePlayer(id);
    this.state.players.delete(id);
    this.addHuman(id, player.name, team, slot);
  }

  private setTeamSize(size: TeamSize): void {
    this.engine.layout = TEAM_LAYOUTS[size];
    this.state.teamSize = size;
  }

  /** Waiting room only: re-seats everyone in the new format, if every team still fits. */
  private changeTeamSize(size: TeamSize): void {
    const humans = this.engine.players.map((p) => ({ id: p.id, name: p.name, team: p.team }));
    if ([Team.A, Team.B].some((team) => humans.filter((h) => h.team === team).length > size)) return;
    for (const human of humans) {
      this.engine.removePlayer(human.id);
      this.state.players.delete(human.id);
    }
    this.setTeamSize(size);
    for (const human of humans) this.addHuman(human.id, human.name, human.team, this.freeSlot(human.team) ?? 0);
  }

  private addHuman(id: string, name: string, team: Team, slot: number): void {
    const human = this.engine.addPlayer(id, name, team, false, slot);
    this.state.players.set(id, createPlayerState(human));
  }

  private freeSlot(team: Team): number | undefined {
    const used = new Set(this.engine.players.filter((p) => p.team === team).map((p) => p.slot));
    // The serving slot first, so a lone human serves.
    const { serverSlot, formation } = this.engine.layout;
    const order = [serverSlot, ...formation.map((_, slot) => slot).filter((slot) => slot !== serverSlot)];
    return order.find((slot) => !used.has(slot));
  }

  private teamWithMoreRoom(): Team {
    const countA = this.engine.players.filter((p) => p.team === Team.A).length;
    const countB = this.engine.players.length - countA;
    return countB < countA ? Team.B : Team.A;
  }

  private fillWithBots(): void {
    for (const team of [Team.A, Team.B]) {
      for (let slot = this.freeSlot(team); slot !== undefined; slot = this.freeSlot(team)) this.addBot(team, slot);
    }
  }

  private addBot(team: Team, slot: number): EnginePlayer {
    const id = `bot-${this.botCount}`;
    const bot = this.engine.addPlayer(id, BOT_NAMES[this.botCount % BOT_NAMES.length], team, true, slot);
    this.state.players.set(id, createPlayerState(bot));
    this.botCount++;
    return bot;
  }

  private startMatch(): void {
    this.stats.reset();
    this.engine.startMatch();
    this.state.started = true;
    syncStateFromEngine(this.state, this.engine);
  }

  private update(): void {
    if (this.state.started) {
      this.engine.step();
      if (this.tutorial) {
        this.tutorial.update();
        syncTutorialState(this.state, this.tutorial);
      }
      syncStateFromEngine(this.state, this.engine);
      if (this.mode === RoomMode.Public && this.engine.phase === MatchPhase.MatchOver) this.recordRankedResults();
      const showcaseOver = this.mode === RoomMode.Showcase && this.engine.phase === MatchPhase.MatchOver;
      if (showcaseOver && this.engine.phaseTime >= SHOWCASE_RESTART_SECONDS) this.engine.startMatch();
    }

    this.ticksSinceSend++;
    if (this.ticksSinceSend < SEND_EVERY_TICKS) return;
    this.ticksSinceSend = 0;
    this.broadcastPatch();
    if (!this.state.started) return;
    for (const client of this.clients) {
      const player = this.engine.getPlayer(client.sessionId);
      if (player && !player.isBot) client.send(ServerMessage.SelfState, encodeSelfState(player.ack, player.sim));
    }
  }

  /** Once per ranked quick match: PDL for every human who played it to the end, sent to each of them. */
  private recordRankedResults(): void {
    if (this.rankRecorded) return;
    this.rankRecorded = true;
    const ranks = container.resolve(RankService);
    const teamSize = this.state.teamSize as TeamSize;
    for (const [sessionId, userId] of this.rankedUsers) {
      const player = this.engine.getPlayer(sessionId);
      if (!player) continue;
      const won = player.team === this.engine.winnerTeam;
      ranks
        .recordMatch(userId, won, this.stats.of(sessionId), teamSize)
        .then((result) => {
          if (result)
            this.clients.find((client) => client.sessionId === sessionId)?.send(ServerMessage.RankResult, result);
        })
        .catch((error: unknown) => console.error('[rank] could not record a match result', error));
    }
  }

  /** Leaving a quick match before its end costs the worst loss (the bot that takes over earns nothing). */
  private recordAbandon(sessionId: string): void {
    const userId = this.rankedUsers.get(sessionId);
    if (!userId || this.rankRecorded) return;
    this.rankedUsers.delete(sessionId);
    container
      .resolve(RankService)
      .recordAbandon(userId, this.stats.of(sessionId))
      .catch((error: unknown) => console.error('[rank] could not record an abandon', error));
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
