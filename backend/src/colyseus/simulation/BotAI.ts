import {
  BUMP_ZONE,
  BallMode,
  Buttons,
  DIVE_COST,
  FIXED_DT,
  FRONT_ROW_SLOTS,
  HitKind,
  JUMP_SERVE_SPEED,
  MAX_TOUCHES,
  MatchPhase,
  NET_PLAYER_GAP,
  PlayerAction,
  SPIKE_SPEED,
  SPIKE_ZONE,
  ServeState,
  Team,
  WALK_SPEED,
  findDescendingSample,
  formationPosition,
  hitZoneOverlap,
  otherTeam,
  teamSide,
  type CourtSide,
  type Point2,
} from '@volleyio/shared';

import { aimNoise, chooseOpenSpot, isClearlyOut } from './botTactics.js';
import type { MatchEngine } from './MatchEngine.js';
import type { EnginePlayer } from './types.js';

const TEAMS: ReadonlyArray<Team> = [Team.A, Team.B];

const BUMP_CONTACT_HEIGHT = 1.15;
const SPIKE_CONTACT_HEIGHT = 3.45;
const SPIKE_MIN_CONTACT_HEIGHT = 2.6;
const ATTACK_MAX_NET_DISTANCE = 3.5;
const MIN_ATTACK_TICKS = 24;
const SPIKE_JUMP_LEAD = 0.3;
const SPIKE_JUMP_MAX_DISTANCE = 1;
const BLOCK_CHANCE = 0.55;
const BLOCK_JUMP_LEAD_MIN = 0.2;
const BLOCK_JUMP_LEAD_RANDOM = 0.22;
const BLOCK_X_ERROR = 0.5;
/** Bots swing at the ball once it is this deep inside the spike zone (or starts leaving it). */
const SPIKE_SWING_OVERLAP = 0.35;
/** Bots only bump once the ball is reasonably centered in the zone (or starts leaving it). */
const BUMP_SWING_OVERLAP = 0.8;
const SERVE_JUMP_CONTACT_HEIGHT = 3.4;
const SERVE_FLOAT_CONTACT_HEIGHT = 1.6;
const SETTER_SPOT = { x: 0.8, depth: 1.9 } as const;
const SET_DEPTH = 0.9;
const ATTACK_X = 2.6;
const ATTACK_APPROACH_DEPTH = 3.2;
const HUMAN_DISTANCE_WEIGHT = 0.8;
const PREFERRED_ATTACKER_BONUS = 3;
const REACTION_MIN_TICKS = 7;
const REACTION_RANDOM_TICKS = 7;
const SPRINT_STAMINA_RESERVE = 25;
/** Hard-driven balls (spikes, jump serves) are read later and sometimes misread. */
const HARD_BALL_SPEED = 12;
const HARD_BALL_EXTRA_REACTION_TICKS = 10;
const MISREAD_CHANCE = 0.35;
const MISREAD_MIN_OFFSET = 1.6;
const MISREAD_RANDOM_OFFSET = 1;
const HARD_BALL_AIM_NOISE_PER_SPEED = 0.15;
const AIM_NOISE = { receive: 0.7, set: 0.4, attack: 0.7, serve: 0.8 } as const;

type TouchStyle = 'bump' | 'spike';

interface TeamPlan {
  version: number;
  phase: MatchPhase;
  readyTick: number;
  toucherId: string;
  style: TouchStyle;
  contactTick: number;
  contactX: number;
  contactY: number;
  contactZ: number;
  aimX: number;
  aimZ: number;
  blockerId: string;
  blockX: number;
  blockTick: number;
  blockLead: number;
  /** Who the last set was aimed at (kept across plans until a new possession starts). */
  attackerId: string;
}

interface BotMemory {
  servePrepared: boolean;
  serveDelay: number;
  serveJump: boolean;
  serveAimX: number;
  serveAimZ: number;
  lastSpikeOverlap: number;
  lastBumpOverlap: number;
}

function createPlan(): TeamPlan {
  return {
    version: -1,
    phase: MatchPhase.Waiting,
    readyTick: 0,
    toucherId: '',
    style: 'bump',
    contactTick: 0,
    contactX: 0,
    contactY: 0,
    contactZ: 0,
    aimX: 0,
    aimZ: 0,
    blockerId: '',
    blockX: 0,
    blockTick: 0,
    blockLead: BLOCK_JUMP_LEAD_MIN,
    attackerId: '',
  };
}

/**
 * Team-level 4v4 bot brain. Every tick it produces a PlayerInput per bot — the same contract
 * humans send — so bots obey exactly the same movement, stamina and hit-zone rules.
 */
export class BotAI {
  private readonly plans: Record<Team, TeamPlan> = { [Team.A]: createPlan(), [Team.B]: createPlan() };
  private readonly memory = new Map<string, BotMemory>();
  private readonly spot: Point2 = { x: 0, z: 0 };
  private readonly drive = { x: 0, y: 0, z: 0, speed: SPIKE_SPEED };

  constructor(private readonly engine: MatchEngine) {}

  update(dt: number): void {
    for (const team of TEAMS) this.refreshPlan(team);
    for (const bot of this.engine.players) {
      if (bot.isBot) this.driveBot(bot, dt);
    }
  }

  // ---------------------------------------------------------------- planning

  private refreshPlan(team: Team): void {
    const e = this.engine;
    const plan = this.plans[team];
    if (plan.version === e.ballVersion && plan.phase === e.phase) return;
    plan.version = e.ballVersion;
    plan.phase = e.phase;
    plan.toucherId = '';
    plan.blockerId = '';
    plan.readyTick = e.tick + REACTION_MIN_TICKS + Math.floor(Math.random() * REACTION_RANDOM_TICKS);
    if (e.phase !== MatchPhase.Rally || e.ball.mode !== BallMode.Flight || e.serveInProgress) return;
    if (!e.trajectory.landed) return;

    const side = teamSide(team);
    if (e.trajectory.landZ * side > 0) this.planReceive(team, plan, side);
    else this.planDefense(team, plan, side);
  }

  /** Forces an immediate re-plan without a new reaction delay (e.g. a missed spike approach). */
  private replanNow(team: Team): void {
    const plan = this.plans[team];
    plan.version = -1;
    this.refreshPlan(team);
    plan.readyTick = this.engine.tick;
  }

  private planReceive(team: Team, plan: TeamPlan, side: CourtSide): void {
    const e = this.engine;
    const traj = e.trajectory;
    const ownPossession = e.touchTeam === team;
    const touches = ownPossession ? e.touchCount : 0;
    if (touches >= MAX_TOUCHES) return;
    if (!ownPossession && isClearlyOut(traj.landX, traj.landZ)) return;
    if (!ownPossession) plan.attackerId = '';

    const nextTouch = touches + 1;
    const excludeId = ownPossession && !e.lastTouchWasBlock ? e.lastToucherId : '';

    let style: TouchStyle = 'bump';
    let index = -1;
    if (nextTouch === MAX_TOUCHES) {
      index = this.findAttackSample(side);
      if (index >= 0) style = 'spike';
    }
    if (index < 0) index = this.findBumpSample(side);
    if (index < 0) return;

    let cx = traj.xs[index];
    const cy = traj.ys[index];
    let cz = traj.zs[index];
    const incomingSpeed = Math.hypot(e.ball.vx, e.ball.vz);
    const hardBall = !ownPossession && incomingSpeed > HARD_BALL_SPEED;
    if (hardBall) {
      plan.readyTick += Math.floor(Math.random() * HARD_BALL_EXTRA_REACTION_TICKS);
      if (Math.random() < MISREAD_CHANCE) {
        const angle = Math.random() * Math.PI * 2;
        const offset = MISREAD_MIN_OFFSET + Math.random() * MISREAD_RANDOM_OFFSET;
        cx += Math.cos(angle) * offset;
        cz += Math.sin(angle) * offset;
      }
    }
    const preferred = style === 'spike' ? plan.attackerId : '';
    const toucher = this.chooseToucher(team, cx, cz, excludeId, preferred);
    if (!toucher) return;

    plan.toucherId = toucher.id;
    plan.style = style;
    plan.contactTick = e.tick + index + 1;
    plan.contactX = cx;
    plan.contactY = cy;
    plan.contactZ = cz;

    if (nextTouch === 1) {
      const noise =
        AIM_NOISE.receive + (hardBall ? (incomingSpeed - HARD_BALL_SPEED) * HARD_BALL_AIM_NOISE_PER_SPEED : 0);
      plan.aimX = SETTER_SPOT.x * side + aimNoise(noise);
      plan.aimZ = SETTER_SPOT.depth * side + aimNoise(noise);
    } else if (nextTouch === 2) {
      const attacker = this.chooseAttacker(team, toucher.id);
      plan.attackerId = attacker?.id ?? '';
      const homeX = attacker ? formationPosition(side, attacker.slot, this.spot).x : ATTACK_X;
      plan.aimX = Math.sign(homeX || 1) * ATTACK_X + aimNoise(AIM_NOISE.set);
      plan.aimZ = SET_DEPTH * side + aimNoise(AIM_NOISE.set) * 0.5;
    } else {
      this.chooseAttackTarget(plan, side);
    }
  }

  private chooseAttackTarget(plan: TeamPlan, side: CourtSide): void {
    const defendingSide = -side as CourtSide;
    const players = this.engine.players;
    if (plan.style === 'spike') {
      this.drive.x = plan.contactX;
      this.drive.y = plan.contactY;
      this.drive.z = plan.contactZ;
      this.drive.speed = SPIKE_SPEED;
      if (chooseOpenSpot(defendingSide, players, this.spot, this.drive)) {
        plan.aimX = this.spot.x + aimNoise(AIM_NOISE.attack);
        plan.aimZ = this.spot.z + aimNoise(AIM_NOISE.attack);
        return;
      }
      plan.style = 'bump';
    }
    chooseOpenSpot(defendingSide, players, this.spot);
    plan.aimX = this.spot.x + aimNoise(AIM_NOISE.attack);
    plan.aimZ = this.spot.z + aimNoise(AIM_NOISE.attack);
  }

  private planDefense(team: Team, plan: TeamPlan, side: CourtSide): void {
    const e = this.engine;
    if (e.touchTeam !== otherTeam(team) || e.touchCount < 1 || Math.random() > BLOCK_CHANCE) return;
    const traj = e.trajectory;
    let index = -1;
    for (let i = 1; i < traj.count; i++) {
      const z = traj.zs[i];
      const y = traj.ys[i];
      const theirSide = z * side < -0.3 && Math.abs(z) < ATTACK_MAX_NET_DISTANCE;
      if (theirSide && y < traj.ys[i - 1] && y <= SPIKE_CONTACT_HEIGHT + 0.2 && y >= SPIKE_MIN_CONTACT_HEIGHT) {
        index = i;
        break;
      }
    }
    if (index < 0) return;
    const attackX = traj.xs[index];
    let blocker: EnginePlayer | undefined;
    let bestDist = Number.POSITIVE_INFINITY;
    for (const p of e.players) {
      if (p.team !== team || !p.isBot || !FRONT_ROW_SLOTS.includes(p.slot)) continue;
      const dist = Math.abs(p.sim.x - attackX);
      if (dist < bestDist) {
        bestDist = dist;
        blocker = p;
      }
    }
    if (!blocker) return;
    plan.blockerId = blocker.id;
    plan.blockX = Math.max(-4, Math.min(4, attackX + aimNoise(BLOCK_X_ERROR)));
    plan.blockTick = e.tick + index + 1;
    plan.blockLead = BLOCK_JUMP_LEAD_MIN + Math.random() * BLOCK_JUMP_LEAD_RANDOM;
  }

  private findBumpSample(side: CourtSide): number {
    const traj = this.engine.trajectory;
    let lastOnSide = -1;
    for (let i = 1; i < traj.count; i++) {
      if (traj.zs[i] * side <= 0.25) continue;
      lastOnSide = i;
      if (traj.ys[i] <= BUMP_CONTACT_HEIGHT && traj.ys[i] < traj.ys[i - 1]) return i;
    }
    return lastOnSide;
  }

  private findAttackSample(side: CourtSide): number {
    const traj = this.engine.trajectory;
    for (let i = MIN_ATTACK_TICKS; i < traj.count; i++) {
      const distToNet = traj.zs[i] * side;
      if (distToNet <= 0.3 || distToNet >= ATTACK_MAX_NET_DISTANCE) continue;
      const y = traj.ys[i];
      if (y < traj.ys[i - 1] && y <= SPIKE_CONTACT_HEIGHT && y >= SPIKE_MIN_CONTACT_HEIGHT) return i;
    }
    return -1;
  }

  private chooseToucher(
    team: Team,
    x: number,
    z: number,
    excludeId: string,
    preferredId: string,
  ): EnginePlayer | undefined {
    let best: EnginePlayer | undefined;
    let bestCost = Number.POSITIVE_INFINITY;
    for (const p of this.engine.players) {
      if (p.team !== team || p.id === excludeId) continue;
      let cost = Math.hypot(p.sim.x - x, p.sim.z - z) * (p.isBot ? 1 : HUMAN_DISTANCE_WEIGHT);
      if (p.id === preferredId) cost -= PREFERRED_ATTACKER_BONUS;
      if (cost < bestCost) {
        bestCost = cost;
        best = p;
      }
    }
    return best;
  }

  private chooseAttacker(team: Team, setterId: string): EnginePlayer | undefined {
    const front: EnginePlayer[] = [];
    let fallback: EnginePlayer | undefined;
    for (const p of this.engine.players) {
      if (p.team !== team || p.id === setterId) continue;
      fallback ??= p;
      if (FRONT_ROW_SLOTS.includes(p.slot)) front.push(p);
    }
    if (front.length === 0) return fallback;
    return front[Math.floor(Math.random() * front.length)];
  }

  // ---------------------------------------------------------------- driving

  private memoryOf(bot: EnginePlayer): BotMemory {
    let mem = this.memory.get(bot.id);
    if (!mem) {
      mem = {
        servePrepared: false,
        serveDelay: 0,
        serveJump: false,
        serveAimX: 0,
        serveAimZ: 0,
        lastSpikeOverlap: 2,
        lastBumpOverlap: 2,
      };
      this.memory.set(bot.id, mem);
    }
    return mem;
  }

  private driveBot(bot: EnginePlayer, dt: number): void {
    const e = this.engine;
    const input = bot.botInput;
    const mem = this.memoryOf(bot);
    input.buttons = 0;
    input.ax = e.ball.x;
    input.az = e.ball.z;
    if (bot.sim.serveState === ServeState.None) mem.servePrepared = false;

    const isServer = bot.id === e.serverId;
    if (isServer && bot.sim.serveState !== ServeState.None) {
      this.driveServe(bot, mem, dt);
      return;
    }
    if (e.phase !== MatchPhase.Rally) {
      this.moveToHome(bot);
      return;
    }
    const plan = this.plans[bot.team];
    if (e.tick < plan.readyTick) return; // still "reading" the play: keep the previous movement
    if (plan.toucherId === bot.id) this.driveTouch(bot, plan, mem);
    else if (plan.blockerId === bot.id) this.driveBlock(bot, plan);
    else this.driveCover(bot, plan);
  }

  private driveServe(bot: EnginePlayer, mem: BotMemory, dt: number): void {
    const e = this.engine;
    const sim = bot.sim;
    const input = bot.botInput;
    if (!mem.servePrepared) this.prepareServe(bot, mem);
    input.ax = mem.serveAimX;
    input.az = mem.serveAimZ;
    input.mx = 0;
    input.mz = 0;

    if (sim.serveState === ServeState.Holding) {
      if (e.phase !== MatchPhase.PreServe) return;
      mem.serveDelay -= dt;
      if (mem.serveDelay <= 0) input.buttons |= Buttons.PrimaryPressed;
      return;
    }

    const traj = e.trajectory;
    const contactHeight = mem.serveJump ? SERVE_JUMP_CONTACT_HEIGHT : SERVE_FLOAT_CONTACT_HEIGHT;
    const index = findDescendingSample(traj, contactHeight);
    if (index >= 0) {
      const zone = mem.serveJump ? SPIKE_ZONE : BUMP_ZONE;
      this.moveToContact(bot, traj.xs[index], traj.zs[index], zone.forward, false);
    }
    if (mem.serveJump) {
      if (sim.grounded && index >= 0 && (index + 1) * FIXED_DT <= SPIKE_JUMP_LEAD) {
        input.buttons |= Buttons.JumpPressed | Buttons.JumpHeld;
      } else if (!sim.grounded) {
        input.buttons |= Buttons.JumpHeld;
        if (this.spikeSwingReady(bot, mem)) input.buttons |= Buttons.PrimaryPressed;
      }
    } else if (e.ball.vy < 0 && this.bumpReady(bot, mem)) {
      input.buttons |= Buttons.PrimaryPressed;
    }
  }

  private prepareServe(bot: EnginePlayer, mem: BotMemory): void {
    const sim = bot.sim;
    const defendingSide = -sim.side as CourtSide;
    mem.servePrepared = true;
    mem.serveDelay = 0.9 + Math.random() * 0.9;
    mem.serveJump = false;
    if (sim.stamina > 45 && Math.random() < 0.5) {
      // Jump serve: estimate the contact point in front of the server and keep only drivable spots.
      this.drive.x = sim.x + Math.sin(sim.yaw) * 0.8;
      this.drive.y = SERVE_JUMP_CONTACT_HEIGHT;
      this.drive.z = sim.z + Math.cos(sim.yaw) * 0.8;
      this.drive.speed = JUMP_SERVE_SPEED;
      mem.serveJump = chooseOpenSpot(defendingSide, this.engine.players, this.spot, this.drive);
    }
    if (!mem.serveJump) chooseOpenSpot(defendingSide, this.engine.players, this.spot);
    mem.serveAimX = this.spot.x + aimNoise(AIM_NOISE.serve);
    mem.serveAimZ = this.spot.z + aimNoise(AIM_NOISE.serve);
  }

  private driveTouch(bot: EnginePlayer, plan: TeamPlan, mem: BotMemory): void {
    const e = this.engine;
    const sim = bot.sim;
    const input = bot.botInput;
    const timeLeft = (plan.contactTick - e.tick) * FIXED_DT;
    input.ax = plan.aimX;
    input.az = plan.aimZ;

    if (plan.style === 'spike') {
      const dist = this.moveToContact(bot, plan.contactX, plan.contactZ, SPIKE_ZONE.forward, true);
      if (sim.grounded) {
        if (timeLeft > SPIKE_JUMP_LEAD) return;
        if (dist <= SPIKE_JUMP_MAX_DISTANCE && sim.action === PlayerAction.None) {
          input.buttons |= Buttons.JumpPressed | Buttons.JumpHeld;
          return;
        }
        this.replanNow(bot.team); // approach failed: fall back to a bump next tick
        return;
      }
      input.buttons |= Buttons.JumpHeld;
      if (this.spikeSwingReady(bot, mem)) input.buttons |= Buttons.PrimaryPressed;
      return;
    }

    this.moveToContact(bot, plan.contactX, plan.contactZ, BUMP_ZONE.forward, true, timeLeft);
    if (!sim.grounded) return;
    if (this.tryDive(bot, plan, timeLeft)) return;
    if (this.bumpReady(bot, mem)) input.buttons |= Buttons.PrimaryPressed;
  }

  private tryDive(bot: EnginePlayer, plan: TeamPlan, timeLeft: number): boolean {
    const sim = bot.sim;
    if (timeLeft <= 0 || timeLeft > 0.32) return false;
    if (sim.action !== PlayerAction.None || sim.diveCooldown > 0 || sim.exhausted || sim.stamina < DIVE_COST) {
      return false;
    }
    const dx = plan.contactX - sim.x;
    const dz = plan.contactZ - sim.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 1.6 || dist > 3.8) return false;
    const input = bot.botInput;
    input.mx = dx / dist;
    input.mz = dz / dist;
    input.buttons |= Buttons.SecondaryPressed;
    return true;
  }

  private driveBlock(bot: EnginePlayer, plan: TeamPlan): void {
    const e = this.engine;
    const sim = bot.sim;
    const input = bot.botInput;
    const targetZ = sim.side * (NET_PLAYER_GAP + 0.1);
    input.ax = plan.blockX;
    input.az = -sim.side * 6;
    this.moveTo(bot, plan.blockX, targetZ, true);
    const timeLeft = (plan.blockTick - e.tick) * FIXED_DT;
    if (sim.grounded) {
      const ready = Math.abs(sim.x - plan.blockX) < 1.2 && sim.action === PlayerAction.None;
      if (ready && timeLeft <= plan.blockLead && timeLeft > -0.1) {
        input.buttons |= Buttons.JumpPressed | Buttons.JumpHeld;
      }
      return;
    }
    input.buttons |= Buttons.JumpHeld;
    if (!sim.airActionUsed && sim.action === PlayerAction.None) input.buttons |= Buttons.SecondaryPressed;
  }

  private driveCover(bot: EnginePlayer, plan: TeamPlan): void {
    const e = this.engine;
    const side = bot.sim.side;
    if (bot.id === plan.attackerId && e.touchTeam === bot.team) {
      // Expected attacker: wait at the approach spot for the set.
      const homeX = formationPosition(side, bot.slot, this.spot).x;
      this.moveTo(bot, Math.sign(homeX || 1) * ATTACK_X, ATTACK_APPROACH_DEPTH * side, false);
      return;
    }
    const home = formationPosition(side, bot.slot, this.spot);
    const shiftX = Math.max(-1.5, Math.min(1.5, (e.ball.x - home.x) * 0.25));
    this.moveTo(bot, home.x + shiftX, home.z, false);
  }

  private moveToHome(bot: EnginePlayer): void {
    const home = formationPosition(bot.sim.side, bot.slot, this.spot);
    this.moveTo(bot, home.x, home.z, false);
  }

  /** Moves so the hit zone (offset `zoneForward` toward the aim) is centered on the contact point. */
  private moveToContact(
    bot: EnginePlayer,
    contactX: number,
    contactZ: number,
    zoneForward: number,
    urgent: boolean,
    timeLeft = 0,
  ): number {
    const input = bot.botInput;
    let fx = input.ax - contactX;
    let fz = input.az - contactZ;
    const len = Math.hypot(fx, fz);
    if (len > 1e-3) {
      fx /= len;
      fz /= len;
    } else {
      fx = 0;
      fz = -bot.sim.side;
    }
    const standX = contactX - fx * zoneForward;
    const standZ = contactZ - fz * zoneForward;
    return this.moveTo(bot, standX, standZ, urgent, timeLeft);
  }

  /** Arrive-style steering toward a point. Returns the remaining distance. */
  private moveTo(bot: EnginePlayer, x: number, z: number, urgent: boolean, timeLeft = 0): number {
    const sim = bot.sim;
    const input = bot.botInput;
    const dx = x - sim.x;
    const dz = z - sim.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.06) {
      input.mx = 0;
      input.mz = 0;
      return dist;
    }
    const magnitude = Math.min(1, dist * 1.3);
    input.mx = (dx / dist) * magnitude;
    input.mz = (dz / dist) * magnitude;
    const canSprint = urgent || sim.stamina > SPRINT_STAMINA_RESERVE;
    const late = timeLeft > 0 ? dist / WALK_SPEED > timeLeft * 0.85 : dist > 3;
    if (canSprint && dist > 1.2 && late) input.buttons |= Buttons.Sprint;
    return dist;
  }

  /** Swing when the ball is well inside the spike zone, or as soon as it starts leaving it. */
  private spikeSwingReady(bot: EnginePlayer, mem: BotMemory): boolean {
    const sim = bot.sim;
    if (sim.action !== PlayerAction.None || sim.airActionUsed) return false;
    const overlap = this.nextTickOverlap(bot, HitKind.Spike);
    if (overlap < 0) {
      mem.lastSpikeOverlap = 2;
      return false;
    }
    const leaving = overlap > mem.lastSpikeOverlap;
    mem.lastSpikeOverlap = overlap;
    return overlap <= SPIKE_SWING_OVERLAP || leaving;
  }

  /** Press the bump once the ball is well inside the zone the server checks (on our side of the net). */
  private bumpReady(bot: EnginePlayer, mem: BotMemory): boolean {
    const sim = bot.sim;
    if (sim.action !== PlayerAction.None || sim.bumpCooldown > 0) return false;
    if (this.engine.ball.z * sim.side < -0.2 && !this.engine.serveInProgress) return false;
    const overlap = this.nextTickOverlap(bot, HitKind.Bump);
    if (overlap < 0) {
      mem.lastBumpOverlap = 2;
      return false;
    }
    const leaving = overlap > mem.lastBumpOverlap;
    mem.lastBumpOverlap = overlap;
    return overlap <= BUMP_SWING_OVERLAP || leaving;
  }

  /** Zone overlap against where the ball will be next tick. */
  private nextTickOverlap(bot: EnginePlayer, kind: HitKind): number {
    const b = this.engine.ball;
    const nx = b.x + b.vx * FIXED_DT;
    const ny = b.y + b.vy * FIXED_DT;
    const nz = b.z + b.vz * FIXED_DT;
    return hitZoneOverlap(bot.sim, kind, nx, ny, nz);
  }
}
