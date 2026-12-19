import {
  ATTACK_LINE_DISTANCE,
  BUMP_ZONE,
  BallMode,
  COURT_HALF_WIDTH,
  Buttons,
  ChargeKind,
  chargePower,
  DIVE_COST,
  FIXED_DT,
  HitKind,
  JUMP_CHARGE_TIME,
  JUMP_VELOCITY_MAX,
  JUMP_VELOCITY_MIN,
  PLAYER_GRAVITY,
  MAX_TOUCHES,
  MatchPhase,
  NET_PLAYER_GAP,
  PlayerAction,
  SET_CHARGE_TIME,
  SET_ZONE,
  SPIKE_CHARGE_TIME,
  SPIKE_ZONE,
  SPRINT_SPEED,
  ServeState,
  Team,
  WALK_SPEED,
  findDescendingSample,
  formationPosition,
  hitZoneOverlap,
  serveTiming,
  otherTeam,
  spikeSpeed,
  teamSide,
  type CourtSide,
  type Point2,
} from '@volleyio/shared';

import { aimNoise, chooseOpenSpot, isClearlyOut, pushAimOut, shankAim } from './botTactics.js';
import type { MatchEngine } from './MatchEngine.js';
import type { EnginePlayer } from './types.js';

const TEAMS: ReadonlyArray<Team> = [Team.A, Team.B];

const BUMP_CONTACT_HEIGHT = 1.15;
const SPIKE_MIN_CONTACT_HEIGHT = 2.6;
const ATTACK_MAX_NET_DISTANCE = 4.2;
const MIN_ATTACK_TICKS = 24;
/** A spiker starts charging the jump only this close to the take-off spot (it keeps running in). */
const SPIKE_CHARGE_MAX_DISTANCE = 2;
/** Attackers charge most of the jump. */
const ATTACK_JUMP_POWER = 0.85;
/**
 * Blockers take off at this speed (about 1.65 m high), whatever the jump range: their timing is tuned
 * for it, and a higher block goes up past the ball.
 */
const BLOCK_JUMP_VELOCITY = 8.3;
const BLOCK_JUMP_POWER = (BLOCK_JUMP_VELOCITY - JUMP_VELOCITY_MIN) / (JUMP_VELOCITY_MAX - JUMP_VELOCITY_MIN);
/** Spike and jump serve power: a random swing in this range, and a weak one when tired. */
const SWING_POWER_MIN = 0.45;
const SWING_POWER_RANDOM = 0.5;
const TIRED_SWING_POWER = 0.3;
const TIRED_STAMINA = 30;
/** Charges start this much earlier than needed, so the release is never cut short. */
const CHARGE_MARGIN = 0.05;
/** An attack jump's take-off speed: charged for ATTACK_JUMP_POWER plus the margin (about 2.1 m high). */
const ATTACK_JUMP_VELOCITY =
  JUMP_VELOCITY_MIN +
  (JUMP_VELOCITY_MAX - JUMP_VELOCITY_MIN) * Math.min(1, ATTACK_JUMP_POWER + CHARGE_MARGIN / JUMP_CHARGE_TIME);
/** Spikers meet the ball at the top of the jump, with the hands at their highest. */
const SPIKE_CONTACT_HEIGHT = ATTACK_JUMP_VELOCITY ** 2 / (2 * PLAYER_GRAVITY) + SPIKE_ZONE.up;
/**
 * Blocking: the front-row player whose rotation spot faces the attacker goes up (in 2v2, whoever plays
 * that half). A bot does it on most attacks; in front of a human the block is theirs, and no bot
 * crosses over to take it.
 */
const BLOCK_CHANCE = 0.9;
const BLOCK_JUMP_LEAD_MIN = 0.2;
const BLOCK_JUMP_LEAD_RANDOM = 0.22;
/**
 * Blockers read the attack roughly (meters of noise along the net): they go up on most sets, but
 * only about 40% of attacks touch the block, so attackers (humans too) can still beat it.
 */
const BLOCK_X_ERROR = 1.8;
/** Blockers stay this far inside the antennas. */
const BLOCK_X_LIMIT = COURT_HALF_WIDTH - 0.5;
/** Bots swing at the ball once it is this deep inside the spike zone (or starts leaving it). */
const SPIKE_SWING_OVERLAP = 0.35;
/** Bots only bump once the ball is reasonably centered in the zone (or starts leaving it). */
const BUMP_SWING_OVERLAP = 0.8;
/** Setters let go of E once the ball is this deep inside the set zone (or starts leaving it). */
const SET_SWING_OVERLAP = 0.7;
const SET_CONTACT_HEIGHT = 2.1;
/**
 * Sets go high (a tap of E), so the other side has time to read them and move the block. A quick set
 * (E held most of the way: low and fast) is rare, and only to a bot attacker standing right next to
 * the setter (like a middle's quick).
 */
const HIGH_SET_POWER = 0;
const QUICK_SET_POWER = 0.8;
const QUICK_SET_MAX_DISTANCE = 2;
const QUICK_SET_CHANCE = 0.3;
const SERVE_JUMP_CONTACT_HEIGHT = 3.4;
/** Float serves: stand so the ball falls through the middle of the bump zone. */
const SERVE_FLOAT_CONTACT_HEIGHT = BUMP_ZONE.up;
/**
 * Serve timing like a person's (see serveTiming): each serve meets the ball off the zone center by a
 * random share of the reach, roughly normal with this spread, so bots miss the way humans do: high in
 * the zone goes long, low goes short or into the net. In simulations about 6-10% of float serves and
 * 12-18% of jump serves miss. Never lower than `latest`, the lowest the ball can be met before it
 * drops past the hands: bots do not let the toss fall.
 */
const SERVE_TIMING = {
  float: { spread: 0.45, latest: -0.45 },
  jump: { spread: 0.3, latest: -0.85 },
} as const;
const SETTER_SPOT = { x: 0.8, depth: 1.9 } as const;
const SET_DEPTH = 0.9;
const ATTACK_X = 3.2;
const ATTACK_APPROACH_DEPTH = 3.85;
/** A human teammate "calls" a ball only when already this close to where it will be played. */
const HUMAN_CLAIM_RADIUS = 1.6;
/**
 * Reception roles (first touch of a possession: serve receive or dig). In 3v3 and 4v4, balls behind
 * the attack line belong to the back row: front-row bots count as this much farther away, so they
 * only take a deep ball nobody in the back can reach. In 2v2, whoever is closest receives.
 */
const FRONT_ROW_RECEIVE_PENALTY = 2.5;
/**
 * A human with reception priority (behind the attack line, or anyone in 2v2) receives every ball
 * they can walk to in time, unless a bot is clearly closer: ties go to the human.
 */
const HUMAN_RECEIVE_BONUS = 1;
/** Slack added to the walking reach when judging whether a human can still get to a ball. */
const HUMAN_REACH_MARGIN = 0.6;
/**
 * Heights at which a receiver plays the ball (the reach of a bump). Who a reception belongs to goes
 * by where the ball passes at these heights, the way a player meets a ball coming at them, not by the
 * single point where a bot would bump it.
 */
const PLAYABLE_MIN_HEIGHT = 0.3;
const PLAYABLE_MAX_HEIGHT = 2.3;
/** A reception that passes this close to a human (at those heights) comes right at them: it is theirs. */
const BALL_AT_HUMAN_DISTANCE = 0.8;
/** Backup bot waits this far behind the human's contact point (clear of their swing)... */
const BACKUP_OFFSET = 1.6;
/** ...and at least this far from the human, never cutting across them on the way. */
const BACKUP_HUMAN_SPACING = 1.7;
/**
 * The backup only plays balls the human clearly missed: dropped below this height and already past
 * them (moving away, this far beyond them).
 */
const BACKUP_SAVE_HEIGHT = 0.85;
const PAST_HUMAN_DISTANCE = 0.5;
/**
 * Teams with a human share the attack: when the human is near the net, about half the sets go to
 * them (in front of them, along the net), the rest to a front-row bot. A human playing in the back
 * is not set (they receive). Back-row bots never attack. The human keeps a set made for them while
 * a sprint can still get them there; once it cannot, a front-row bot attacks it instead.
 */
const HUMAN_SET_SHARE = 0.5;
const HUMAN_ATTACK_MAX_DEPTH = 5.6;
const HUMAN_SET_MAX_X = 4.2;
const HUMAN_SET_NOISE = 0.25;
const HUMAN_ATTACK_REACH_MARGIN = 1.5;
/** Attack coverage: the backup hangs back this deep behind the human's spike... */
const ATTACK_COVER_DEPTH = 3;
const ATTACK_COVER_X_FACTOR = 0.5;
/** ...and only chases a ball that is dropping on our side far from the human. */
const ATTACK_SAVE_HEIGHT = 1.3;
const ATTACK_SAVE_HUMAN_DISTANCE = 1.5;
/** Bots keep their current facing while the ball is this close horizontally (no snap-turns). */
const LOOK_STABLE_RADIUS = 2.2;
/** Teammates closer than this push each other apart while positioning. */
const TEAMMATE_SPACING = 1.1;
/** ...and more room around a human, so bots never crowd the player they are supporting. */
const HUMAN_SPACING = 2.2;
/** A bot whose path crosses a human goes around them, this much wider than the spacing. */
const HUMAN_DETOUR_MARGIN = 0.3;
/** Positioning bots turn like people (rad/s); hitters keep exact aim since aim decides the shot. */
const POSITIONING_TURN_RATE = 10;
const TOUCHER_TURN_RATE = 20;
/** Inside this window before contact the toucher's aim must be exact (it decides the shot). */
const EXACT_AIM_WINDOW = 0.3;
const PREFERRED_ATTACKER_BONUS = 3;
const REACTION_MIN_TICKS = 7;
const REACTION_RANDOM_TICKS = 7;
const SPRINT_STAMINA_RESERVE = 25;
/** Hard-driven balls (spikes, jump serves) are read later and sometimes misread. */
const HARD_BALL_SPEED = 12;
const HARD_BALL_EXTRA_REACTION_TICKS = 10;
/** Chance to misread a hard ball, by players per team (fewer defenders each cover more court). */
const MISREAD_CHANCE_BY_TEAM_SIZE: Readonly<Record<number, number>> = { 2: 0.3, 3: 0.32, 4: 0.2 };
const MISREAD_MIN_OFFSET = 0.8;
const MISREAD_RANDOM_OFFSET = 0.8;
/** A misread is noticed and corrected after this many ticks (+ random): late, but not dumb. */
const REREAD_MIN_TICKS = 10;
const REREAD_RANDOM_TICKS = 10;
const HARD_BALL_AIM_NOISE_PER_SPEED = 0.15;
const AIM_NOISE = { receive: 0.7, set: 0.4, attack: 0.7, serve: 0.8 } as const;
/** Unforced errors keep rallies human: attacks sailing out and shanked receptions. */
const ATTACK_ERROR_CHANCE = 0.12;
const SHANK_CHANCE = 0.15;

type TouchStyle = 'bump' | 'set' | 'spike';

interface TeamPlan {
  version: number;
  phase: MatchPhase;
  readyTick: number;
  toucherId: string;
  /** Bot covering a ball the human teammate called. */
  backupId: string;
  /** The toucher is a human attacking a set made for them: the backup covers from a distance. */
  humanAttack: boolean;
  style: TouchStyle;
  /** Charge the toucher aims for (spike or set). */
  power: number;
  contactTick: number;
  contactX: number;
  contactY: number;
  contactZ: number;
  trueContactX: number;
  trueContactZ: number;
  /** Tick at which a misread contact point gets corrected (-1 = no misread). */
  rereadTick: number;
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
  servePower: number;
  /** Where this serve meets the ball in the zone (serveTiming): 0 is the center, positive above it. */
  serveTiming: number;
  lastSpikeOverlap: number;
  lastBumpOverlap: number;
  lastSetOverlap: number;
}

/** Seconds of holding Space for a jump of `power`. */
function jumpChargeTime(power: number): number {
  return power * JUMP_CHARGE_TIME + CHARGE_MARGIN;
}

/** How hard a bot swings a spike or jump serve: a random swing, or a weak one when tired. */
/**
 * Seconds from take-off until the spike zone comes down to `contactHeight` (the top of the jump when
 * that height is out of reach). Spikers meet the ball at the top or on the way down, never on the
 * way up, so they always have time in the air to charge the swing.
 */
function spikeJumpLead(contactHeight: number): number {
  const apexTime = ATTACK_JUMP_VELOCITY / PLAYER_GRAVITY;
  const drop = SPIKE_CONTACT_HEIGHT - contactHeight;
  return drop > 0 ? apexTime + Math.sqrt((2 * drop) / PLAYER_GRAVITY) : apexTime;
}

/** Roughly normal noise (sum of three uniforms) with standard deviation `spread`. */
function normalNoise(spread: number): number {
  return (Math.random() + Math.random() + Math.random() - 1.5) * 2 * spread;
}

function swingPower(bot: EnginePlayer): number {
  if (bot.sim.stamina < TIRED_STAMINA) return TIRED_SWING_POWER;
  return SWING_POWER_MIN + Math.random() * SWING_POWER_RANDOM;
}

function createPlan(): TeamPlan {
  return {
    version: -1,
    phase: MatchPhase.Waiting,
    readyTick: 0,
    toucherId: '',
    backupId: '',
    humanAttack: false,
    style: 'bump',
    power: 0,
    contactTick: 0,
    contactX: 0,
    contactY: 0,
    contactZ: 0,
    trueContactX: 0,
    trueContactZ: 0,
    rereadTick: -1,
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
  private readonly drive = { x: 0, y: 0, z: 0, speed: 0 };

  constructor(private readonly engine: MatchEngine) {}

  update(dt: number): void {
    for (const team of TEAMS) {
      this.refreshPlan(team);
      this.monitorPlan(team);
    }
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
    plan.backupId = '';
    plan.humanAttack = false;
    plan.blockerId = '';
    plan.rereadTick = -1;
    plan.readyTick = e.tick + REACTION_MIN_TICKS + Math.floor(Math.random() * REACTION_RANDOM_TICKS);
    if (e.phase !== MatchPhase.Rally || e.ball.mode !== BallMode.Flight || e.serveInProgress) return;
    if (!e.trajectory.landed) return;
    // Our own serve that will not cross the net is lost: nobody may play it.
    if (e.serveOnOwnSide && team === e.servingTeam) return;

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

  private planReceive(team: Team, plan: TeamPlan, side: CourtSide, allowSpike = true): void {
    const e = this.engine;
    const traj = e.trajectory;
    const ownPossession = e.touchTeam === team;
    const touches = ownPossession ? e.touchCount : 0;
    if (touches >= MAX_TOUCHES) return;
    if (!ownPossession && isClearlyOut(traj.landX, traj.landZ)) return;
    if (!ownPossession) plan.attackerId = '';

    // A ball off our own block is received like a dig, by the back row: never by the blocker, who is
    // still landing at the net.
    const receiving = !ownPossession || e.lastTouchWasBlock;
    const nextTouch = touches + 1;
    const excludeId = ownPossession ? e.lastToucherId : '';

    let style: TouchStyle = 'bump';
    let index = -1;
    if (nextTouch === MAX_TOUCHES && allowSpike) {
      index = this.findAttackSample(side);
      if (index >= 0) style = 'spike';
    } else if (nextTouch === 2) {
      index = findDescendingSample(traj, SET_CONTACT_HEIGHT);
      if (index >= 0 && traj.zs[index] * side > 0.25) style = 'set';
      else index = -1;
    }
    if (index < 0) index = this.findBumpSample(side);
    if (index < 0) return;

    let cx = traj.xs[index];
    const cy = traj.ys[index];
    let cz = traj.zs[index];
    plan.trueContactX = cx;
    plan.trueContactZ = cz;
    const incomingSpeed = Math.hypot(e.ball.vx, e.ball.vz) * e.ball.pace;
    const hardBall = !ownPossession && incomingSpeed > HARD_BALL_SPEED;
    if (hardBall) {
      plan.readyTick += Math.floor(Math.random() * HARD_BALL_EXTRA_REACTION_TICKS);
      if (Math.random() < (MISREAD_CHANCE_BY_TEAM_SIZE[e.layout.formation.length] ?? 0.2)) {
        const angle = Math.random() * Math.PI * 2;
        const offset = MISREAD_MIN_OFFSET + Math.random() * MISREAD_RANDOM_OFFSET;
        cx += Math.cos(angle) * offset;
        cz += Math.sin(angle) * offset;
        plan.rereadTick = plan.readyTick + REREAD_MIN_TICKS + Math.floor(Math.random() * REREAD_RANDOM_TICKS);
      }
    }
    const attacker =
      nextTouch === MAX_TOUCHES ? this.humanAttacker(team, plan, excludeId, (index + 1) * FIXED_DT) : undefined;
    const preferred = style === 'spike' ? plan.attackerId : '';
    const bot = this.chooseToucher(team, cx, cz, excludeId, preferred, style === 'spike', receiving);
    const human = attacker ?? this.humanClaim(team, plan.trueContactX, plan.trueContactZ, excludeId, bot, receiving);
    const toucher = human ?? bot;
    if (!toucher) {
      // No front-row bot can attack it: play it over with a bump like any other ball.
      if (style === 'spike') this.planReceive(team, plan, side, false);
      return;
    }

    plan.toucherId = toucher.id;
    plan.backupId = human && bot ? bot.id : '';
    plan.humanAttack = attacker !== undefined;
    plan.style = style;
    plan.power = style === 'spike' ? swingPower(toucher) : HIGH_SET_POWER;
    plan.contactTick = e.tick + index + 1;
    plan.contactX = cx;
    plan.contactY = cy;
    plan.contactZ = cz;

    if (nextTouch === 1) {
      const noise =
        AIM_NOISE.receive + (hardBall ? (incomingSpeed - HARD_BALL_SPEED) * HARD_BALL_AIM_NOISE_PER_SPEED : 0);
      plan.aimX = SETTER_SPOT.x * side + aimNoise(noise);
      plan.aimZ = SETTER_SPOT.depth * side + aimNoise(noise);
      if (hardBall && Math.random() < SHANK_CHANCE) {
        this.spot.x = plan.aimX;
        this.spot.z = plan.aimZ;
        shankAim(side, this.spot);
        plan.aimX = this.spot.x;
        plan.aimZ = this.spot.z;
      }
    } else if (nextTouch === 2) {
      const attacker = this.chooseAttacker(team, toucher.id);
      plan.attackerId = attacker?.id ?? '';
      const nextToSetter = attacker && Math.hypot(attacker.sim.x - cx, attacker.sim.z - cz) <= QUICK_SET_MAX_DISTANCE;
      if (attacker && !attacker.isBot) {
        // Feed the human: a clean set right in front of them, along the net.
        const x = Math.max(-HUMAN_SET_MAX_X, Math.min(HUMAN_SET_MAX_X, attacker.sim.x));
        plan.aimX = x + aimNoise(HUMAN_SET_NOISE);
        plan.aimZ = SET_DEPTH * side + aimNoise(HUMAN_SET_NOISE) * 0.5;
      } else if (attacker && nextToSetter && Math.random() < QUICK_SET_CHANCE) {
        // Quick set: low and fast, to the attacker right beside the setter.
        plan.power = QUICK_SET_POWER;
        plan.aimX = attacker.sim.x + aimNoise(AIM_NOISE.set);
        plan.aimZ = SET_DEPTH * side + aimNoise(AIM_NOISE.set) * 0.5;
      } else {
        const homeX = attacker ? formationPosition(this.engine.layout, side, attacker.slot, this.spot).x : ATTACK_X;
        plan.aimX = Math.sign(homeX || 1) * ATTACK_X + aimNoise(AIM_NOISE.set);
        plan.aimZ = SET_DEPTH * side + aimNoise(AIM_NOISE.set) * 0.5;
      }
    } else {
      this.chooseAttackTarget(plan, side);
    }
  }

  private chooseAttackTarget(plan: TeamPlan, side: CourtSide): void {
    this.pickAttackTarget(plan, side);
    if (Math.random() >= ATTACK_ERROR_CHANCE) return;
    this.spot.x = plan.aimX;
    this.spot.z = plan.aimZ;
    pushAimOut(-side as CourtSide, this.spot);
    plan.aimX = this.spot.x;
    plan.aimZ = this.spot.z;
  }

  private pickAttackTarget(plan: TeamPlan, side: CourtSide): void {
    const defendingSide = -side as CourtSide;
    const players = this.engine.players;
    if (plan.style === 'spike') {
      this.drive.x = plan.contactX;
      this.drive.y = plan.contactY;
      this.drive.z = plan.contactZ;
      this.drive.speed = spikeSpeed(plan.power, false);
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
    // Block the attack after their set, not their reception on its way to the setter.
    if (e.touchTeam !== otherTeam(team) || e.touchCount < 2) return;
    if (Math.random() > BLOCK_CHANCE) return;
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
      if (p.team !== team || !e.layout.frontRow.includes(p.slot)) continue;
      const dist = Math.abs(formationPosition(e.layout, side, p.slot, this.spot).x - attackX);
      if (dist < bestDist) {
        bestDist = dist;
        blocker = p;
      }
    }
    if (!blocker?.isBot) return;
    plan.blockerId = blocker.id;
    plan.blockX = Math.max(-BLOCK_X_LIMIT, Math.min(BLOCK_X_LIMIT, attackX + aimNoise(BLOCK_X_ERROR)));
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
    frontRowOnly = false,
    receiving = false,
  ): EnginePlayer | undefined {
    let best: EnginePlayer | undefined;
    let bestCost = Number.POSITIVE_INFINITY;
    for (const p of this.engine.players) {
      if (p.team !== team || p.id === excludeId || !p.isBot) continue;
      if (frontRowOnly && !this.engine.layout.frontRow.includes(p.slot)) continue;
      let cost = this.touchCost(p, x, z, receiving);
      if (p.id === preferredId) cost -= PREFERRED_ATTACKER_BONUS;
      if (cost < bestCost) {
        bestCost = cost;
        best = p;
      }
    }
    return best;
  }

  /** Distance to the ball, plus the front-row penalty on deep receptions (3v3 and 4v4). */
  private touchCost(p: EnginePlayer, x: number, z: number, receiving: boolean): number {
    const distance = Math.hypot(p.sim.x - x, p.sim.z - z);
    const deep = this.engine.layout.formation.length >= 3 && z * p.sim.side > ATTACK_LINE_DISTANCE;
    const frontRow = this.engine.layout.frontRow.includes(p.slot);
    return receiving && deep && frontRow ? distance + FRONT_ROW_RECEIVE_PENALTY : distance;
  }

  /** Humans behind the attack line receive first in 3v3 and 4v4; in 2v2 both players do. */
  private hasReceivePriority(human: EnginePlayer): boolean {
    return this.engine.layout.formation.length <= 2 || Math.abs(human.sim.z) > ATTACK_LINE_DISTANCE;
  }

  /**
   * Who of the humans takes the ball instead of the best bot, exactly like a team calling "mine!".
   * On a reception, see ownsReception; a human with priority also wins unless the bot is clearly
   * closer. Otherwise a human gets it only when already right there (and nearer than the bot).
   */
  private humanClaim(
    team: Team,
    x: number,
    z: number,
    excludeId: string,
    bestBot: EnginePlayer | undefined,
    receiving: boolean,
  ): EnginePlayer | undefined {
    const botCost = bestBot ? this.touchCost(bestBot, x, z, receiving) : Number.POSITIVE_INFINITY;
    const botPath = receiving && bestBot ? this.pathDistance(bestBot) : Number.POSITIVE_INFINITY;
    for (const p of this.engine.players) {
      if (p.team !== team || p.isBot || p.id === excludeId) continue;
      const distance = Math.hypot(p.sim.x - x, p.sim.z - z);
      if (receiving && this.ownsReception(p, botPath)) return p;
      if (receiving && this.hasReceivePriority(p) && this.canReachPath(p)) {
        if (distance - HUMAN_RECEIVE_BONUS <= botCost) return p;
      }
      if (distance <= HUMAN_CLAIM_RADIUS && distance < botCost) return p;
    }
    return undefined;
  }

  /**
   * A reception is the human's when it comes right at them, or passes nearer to them than to the bot
   * (`botPath` from pathDistance) and they can get there in time: a bot never crosses in front of them.
   */
  private ownsReception(human: EnginePlayer, botPath: number): boolean {
    const path = this.pathDistance(human);
    return (path < botPath || path <= BALL_AT_HUMAN_DISTANCE) && this.canReachPath(human);
  }

  /**
   * How close the ball passes to `p` while playable on their side (at PLAYABLE heights), along the
   * current prediction. Infinity when it never comes down to those heights there.
   */
  private pathDistance(p: EnginePlayer): number {
    const traj = this.engine.trajectory;
    let best = Number.POSITIVE_INFINITY;
    for (let i = 0; i < traj.count; i++) {
      if (!this.playableFor(p, i)) continue;
      best = Math.min(best, Math.hypot(traj.xs[i] - p.sim.x, traj.zs[i] - p.sim.z));
    }
    return best;
  }

  /** Whether a human can still walk to some playable point of the ball's path before the ball does. */
  private canReachPath(p: EnginePlayer): boolean {
    const traj = this.engine.trajectory;
    for (let i = 0; i < traj.count; i++) {
      if (!this.playableFor(p, i)) continue;
      const reach = Math.max(HUMAN_CLAIM_RADIUS, WALK_SPEED * (i + 1) * FIXED_DT + HUMAN_REACH_MARGIN);
      if (Math.hypot(traj.xs[i] - p.sim.x, traj.zs[i] - p.sim.z) <= reach) return true;
    }
    return false;
  }

  /** Whether trajectory sample `i` is on `p`'s side at a height they can play. */
  private playableFor(p: EnginePlayer, i: number): boolean {
    const traj = this.engine.trajectory;
    const y = traj.ys[i];
    return traj.zs[i] * p.sim.side > 0.25 && y >= PLAYABLE_MIN_HEIGHT && y <= PLAYABLE_MAX_HEIGHT;
  }

  /** The human a set was made for keeps the attack while a sprint can still get them to it. */
  private humanAttacker(
    team: Team,
    plan: TeamPlan,
    excludeId: string,
    timeToContact: number,
  ): EnginePlayer | undefined {
    const human = this.engine.getPlayer(plan.attackerId);
    if (!human || human.isBot || human.team !== team || human.id === excludeId) return undefined;
    const distance = Math.hypot(human.sim.x - plan.trueContactX, human.sim.z - plan.trueContactZ);
    return distance <= SPRINT_SPEED * timeToContact + HUMAN_ATTACK_REACH_MARGIN ? human : undefined;
  }

  /** Mid-play corrections: fix misreads, and take over a ball the human called but walked away from. */
  private monitorPlan(team: Team): void {
    const e = this.engine;
    const plan = this.plans[team];
    if (!plan.toucherId || e.tick < plan.readyTick) return;

    if (plan.rereadTick >= 0 && e.tick >= plan.rereadTick) {
      plan.rereadTick = -1;
      plan.contactX = plan.trueContactX;
      plan.contactZ = plan.trueContactZ;
      const current = e.getPlayer(plan.toucherId);
      const receiving = e.touchTeam !== team;
      const excludeId = current?.isBot ? '' : plan.toucherId;
      const best = this.chooseToucher(team, plan.contactX, plan.contactZ, excludeId, '', false, receiving);
      if (current?.isBot && best && best !== current) {
        const currentDist = Math.hypot(current.sim.x - plan.contactX, current.sim.z - plan.contactZ);
        const bestDist = Math.hypot(best.sim.x - plan.contactX, best.sim.z - plan.contactZ);
        if (currentDist - bestDist > 1.5) plan.toucherId = best.id;
      }
    }

    const toucher = e.getPlayer(plan.toucherId);
    if (toucher?.isBot && toucher.sim.charge === ChargeKind.None) {
      this.yieldToHuman(toucher, plan);
      return;
    }
    if (!toucher || toucher.isBot || !plan.backupId) return;
    if (plan.humanAttack) {
      // The human the set was made for can no longer get there, even sprinting: a bot plays it.
      const timeLeft = (plan.contactTick - e.tick) * FIXED_DT;
      const distance = Math.hypot(toucher.sim.x - plan.trueContactX, toucher.sim.z - plan.trueContactZ);
      if (distance > SPRINT_SPEED * Math.max(timeLeft, 0) + HUMAN_ATTACK_REACH_MARGIN) {
        plan.attackerId = '';
        this.replanNow(team);
      }
      return;
    }
    // The human walked away from the ball (it no longer passes anywhere they can get to): the backup plays it.
    if (!this.canReachPath(toucher)) {
      plan.toucherId = plan.backupId;
      plan.backupId = '';
    }
  }

  /**
   * A human who gets to the ball first takes it: the bot (still on the ground, not charging) backs off
   * and covers instead of running into them. Under a set meant for a bot, the human takes the attack;
   * a reception, as soon as it is theirs (ownsReception) as they move toward it.
   */
  private yieldToHuman(bot: EnginePlayer, plan: TeamPlan): void {
    if (!bot.sim.grounded) return;
    const e = this.engine;
    const attack = plan.style === 'spike';
    if (!attack && e.touchTeam === bot.team && !e.lastTouchWasBlock) return;
    const excludeId = e.lastTouchWasBlock ? '' : e.lastToucherId;
    const botPath = attack ? 0 : this.pathDistance(bot);
    for (const p of e.players) {
      if (p.team !== bot.team || p.isBot || p.id === excludeId) continue;
      const theirs = attack
        ? Math.hypot(p.sim.x - plan.trueContactX, p.sim.z - plan.trueContactZ) <= HUMAN_CLAIM_RADIUS
        : this.ownsReception(p, botPath);
      if (!theirs) continue;
      plan.toucherId = p.id;
      plan.backupId = bot.id;
      plan.humanAttack = attack;
      return;
    }
  }

  /**
   * A human teammate near the net (the closest one) gets about half the sets; a human playing in
   * the back is left to receive. The other sets go to a front-row bot; back-row bots are never set.
   */
  private chooseAttacker(team: Team, setterId: string): EnginePlayer | undefined {
    const front: EnginePlayer[] = [];
    let human: EnginePlayer | undefined;
    for (const p of this.engine.players) {
      if (p.team !== team || p.id === setterId) continue;
      if (!p.isBot) {
        if (!human || Math.abs(p.sim.z) < Math.abs(human.sim.z)) human = p;
      } else if (this.engine.layout.frontRow.includes(p.slot)) front.push(p);
    }
    if (front.length === 0) return human;
    const humanAtNet = human !== undefined && Math.abs(human.sim.z) <= HUMAN_ATTACK_MAX_DEPTH;
    if (humanAtNet && Math.random() < HUMAN_SET_SHARE) return human;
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
        servePower: 0,
        serveTiming: 0,
        lastSpikeOverlap: 2,
        lastBumpOverlap: 2,
        lastSetOverlap: 2,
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
    this.lookAtBall(bot);
    if (bot.sim.serveState === ServeState.None) mem.servePrepared = false;

    const isServer = bot.id === e.serverId;
    if (isServer && bot.sim.serveState !== ServeState.None) {
      this.driveServe(bot, mem, dt);
      return;
    }
    if (e.phase !== MatchPhase.Rally) {
      this.moveToHome(bot);
      this.limitTurn(bot, dt, POSITIONING_TURN_RATE);
      return;
    }
    const plan = this.plans[bot.team];
    if (e.tick < plan.readyTick) {
      // Still "reading" the play: keep the previous movement, turn toward the ball naturally.
      this.limitTurn(bot, dt, POSITIONING_TURN_RATE);
      return;
    }
    if (plan.toucherId === bot.id) {
      this.driveTouch(bot, plan, mem);
      if ((plan.contactTick - e.tick) * FIXED_DT > EXACT_AIM_WINDOW) this.limitTurn(bot, dt, TOUCHER_TURN_RATE);
    } else if (plan.backupId === bot.id) this.driveBackup(bot, plan, mem);
    else if (plan.blockerId === bot.id) this.driveBlock(bot, plan);
    else {
      this.driveCover(bot, plan);
      this.limitTurn(bot, dt, POSITIONING_TURN_RATE);
    }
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
      // A full jump right after the toss rises through the ball near the top of the toss: the ball
      // crosses the whole spike zone, and the swing (charged from take-off) meets it at this serve's timing.
      if (!sim.grounded) {
        const ready = sim.charge === ChargeKind.Spike && this.serveReady(bot, mem, HitKind.Spike);
        if (!sim.airActionUsed && !ready) input.buttons |= Buttons.PrimaryHeld;
      } else if (sim.charge !== ChargeKind.Jump || chargePower(sim) < 1) input.buttons |= Buttons.JumpHeld;
    } else if (e.ball.vy < 0 && sim.action === PlayerAction.None && this.serveReady(bot, mem, HitKind.Bump)) {
      input.buttons |= Buttons.PrimaryPressed;
    }
  }

  private prepareServe(bot: EnginePlayer, mem: BotMemory): void {
    const sim = bot.sim;
    const defendingSide = -sim.side as CourtSide;
    mem.servePrepared = true;
    mem.serveDelay = 0.9 + Math.random() * 0.9;
    mem.serveJump = false;
    mem.servePower = swingPower(bot);
    if (sim.stamina > 45 && Math.random() < 0.5) {
      // Jump serve: estimate the contact point in front of the server and keep only drivable spots.
      this.drive.x = sim.x + Math.sin(sim.yaw) * 0.8;
      this.drive.y = SERVE_JUMP_CONTACT_HEIGHT;
      this.drive.z = sim.z + Math.cos(sim.yaw) * 0.8;
      this.drive.speed = spikeSpeed(mem.servePower, true);
      mem.serveJump = chooseOpenSpot(defendingSide, this.engine.players, this.spot, this.drive);
    }
    if (!mem.serveJump) chooseOpenSpot(defendingSide, this.engine.players, this.spot);
    const timing = mem.serveJump ? SERVE_TIMING.jump : SERVE_TIMING.float;
    mem.serveTiming = Math.max(timing.latest, normalNoise(timing.spread));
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
      this.driveSpike(bot, plan, mem, timeLeft);
      return;
    }
    if (plan.style === 'set') {
      this.driveSet(bot, plan, mem, timeLeft);
      return;
    }

    this.moveToContact(bot, plan.contactX, plan.contactZ, BUMP_ZONE.forward, true, timeLeft);
    if (!sim.grounded) return;
    if (this.tryDive(bot, plan, timeLeft)) return;
    if (this.bumpReady(bot, mem)) input.buttons |= Buttons.PrimaryPressed;
  }

  private driveSpike(bot: EnginePlayer, plan: TeamPlan, mem: BotMemory, timeLeft: number): void {
    const sim = bot.sim;
    const dist = this.moveToContact(bot, plan.contactX, plan.contactZ, SPIKE_ZONE.forward, true);
    if (!sim.grounded) {
      this.swingSpike(bot, mem, plan.power, timeLeft);
      return;
    }
    const lead = spikeJumpLead(plan.contactY);
    if (sim.charge !== ChargeKind.Jump) {
      if (timeLeft > lead + jumpChargeTime(ATTACK_JUMP_POWER)) return;
      if (dist > SPIKE_CHARGE_MAX_DISTANCE || sim.action !== PlayerAction.None) {
        this.replanNow(bot.team); // approach failed: fall back to a bump next tick
        return;
      }
    }
    this.chargeJump(bot, timeLeft, lead);
  }

  /** Holds E (charged for the plan's arc) and lets go as the ball drops into the set zone. */
  private driveSet(bot: EnginePlayer, plan: TeamPlan, mem: BotMemory, timeLeft: number): void {
    const sim = bot.sim;
    this.moveToContact(bot, plan.contactX, plan.contactZ, SET_ZONE.forward, true, timeLeft);
    if (!sim.grounded) return;
    if (sim.charge === ChargeKind.Set) {
      if (!this.setReady(bot, mem)) bot.botInput.buttons |= Buttons.SetHeld;
      return;
    }
    const chargeTime = plan.power * SET_CHARGE_TIME + CHARGE_MARGIN;
    if (sim.action === PlayerAction.None && timeLeft <= chargeTime) bot.botInput.buttons |= Buttons.SetHeld;
  }

  /** Holds Space until `lead` seconds before the contact: letting go then is the take-off. */
  private chargeJump(bot: EnginePlayer, timeLeft: number, lead: number): void {
    if (timeLeft > lead || bot.sim.charge !== ChargeKind.Jump) bot.botInput.buttons |= Buttons.JumpHeld;
  }

  /** In the air: hold the click just long enough for `power`, and let go as the ball reaches the zone. */
  private swingSpike(bot: EnginePlayer, mem: BotMemory, power: number, timeLeft: number): void {
    const sim = bot.sim;
    if (sim.airActionUsed) return;
    if (sim.charge === ChargeKind.Spike) {
      if (!this.spikeSwingReady(bot, mem)) bot.botInput.buttons |= Buttons.PrimaryHeld;
      return;
    }
    if (timeLeft <= power * SPIKE_CHARGE_TIME + CHARGE_MARGIN) {
      // A new swing: the ball may already be in reach, so forget how close it came on the last one.
      mem.lastSpikeOverlap = 2;
      bot.botInput.buttons |= Buttons.PrimaryHeld;
    }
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

  /** Covers a ball the human called: waits behind the contact and only saves a clear miss. */
  private driveBackup(bot: EnginePlayer, plan: TeamPlan, mem: BotMemory): void {
    const e = this.engine;
    const sim = bot.sim;
    const input = bot.botInput;
    if (plan.humanAttack) {
      this.coverHumanAttack(bot, plan, mem);
      return;
    }
    // Stand so the contact point lies between the bot and its pass target: facing the target
    // (which is also how the hit zone is oriented) then means facing the falling ball.
    let dirX = plan.aimX - plan.trueContactX;
    let dirZ = plan.aimZ - plan.trueContactZ;
    const length = Math.hypot(dirX, dirZ) || 1;
    dirX /= length;
    dirZ /= length;
    this.spot.x = plan.trueContactX - dirX * BACKUP_OFFSET;
    this.spot.z = plan.trueContactZ - dirZ * BACKUP_OFFSET;
    const human = e.getPlayer(plan.toucherId);
    if (human) this.giveRoom(bot, human, this.spot, BACKUP_HUMAN_SPACING);
    this.moveTo(bot, this.spot.x, this.spot.z, true);
    input.ax = plan.aimX;
    input.az = plan.aimZ;
    if (!sim.grounded || e.ball.y > BACKUP_SAVE_HEIGHT || e.ball.vy > 0) return;
    if (human && !this.ballPast(human)) return;
    if (this.bumpReady(bot, mem)) input.buttons |= Buttons.PrimaryPressed;
  }

  /** Whether the ball already went past `human`: moving away from them, PAST_HUMAN_DISTANCE beyond. */
  private ballPast(human: EnginePlayer): boolean {
    const ball = this.engine.ball;
    const dx = ball.x - human.sim.x;
    const dz = ball.z - human.sim.z;
    return dx * ball.vx + dz * ball.vz > 0 && Math.hypot(dx, dz) > PAST_HUMAN_DISTANCE;
  }

  /** Attack coverage: hang back behind the human's spike and only chase a ball they clearly missed. */
  private coverHumanAttack(bot: EnginePlayer, plan: TeamPlan, mem: BotMemory): void {
    const e = this.engine;
    const side = bot.sim.side;
    const traj = e.trajectory;
    const input = bot.botInput;
    input.ax = plan.aimX;
    input.az = plan.aimZ;
    const human = e.getPlayer(plan.toucherId);
    const dropping = e.ball.vy < 0 && e.ball.y < ATTACK_SAVE_HEIGHT && e.ball.z * side > 0 && traj.landed;
    const humanFar =
      !human || Math.hypot(human.sim.x - traj.landX, human.sim.z - traj.landZ) > ATTACK_SAVE_HUMAN_DISTANCE;
    if (dropping && humanFar) {
      this.moveToContact(bot, traj.landX, traj.landZ, BUMP_ZONE.forward, true);
      if (bot.sim.grounded && this.bumpReady(bot, mem)) input.buttons |= Buttons.PrimaryPressed;
      return;
    }
    this.moveSpaced(bot, plan.trueContactX * ATTACK_COVER_X_FACTOR, plan.trueContactZ + side * ATTACK_COVER_DEPTH);
  }

  /** Rotates the aim point toward its target at a human turn rate instead of snapping. */
  private limitTurn(bot: EnginePlayer, dt: number, rate: number): void {
    const input = bot.botInput;
    const sim = bot.sim;
    const dx = input.ax - sim.x;
    const dz = input.az - sim.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 0.3) return;
    let delta = Math.atan2(dx, dz) - sim.yaw;
    delta = Math.atan2(Math.sin(delta), Math.cos(delta));
    const maxStep = rate * dt;
    if (Math.abs(delta) <= maxStep) return;
    const yaw = sim.yaw + Math.sign(delta) * maxStep;
    const reach = Math.max(distance, 3);
    input.ax = sim.x + Math.sin(yaw) * reach;
    input.az = sim.z + Math.cos(yaw) * reach;
  }

  /** Face the ball, but keep the current facing while it passes close by (no 180° snap-turns). */
  private lookAtBall(bot: EnginePlayer): void {
    const input = bot.botInput;
    const sim = bot.sim;
    const ball = this.engine.ball;
    if (Math.hypot(ball.x - sim.x, ball.z - sim.z) > LOOK_STABLE_RADIUS) {
      input.ax = ball.x;
      input.az = ball.z;
      return;
    }
    input.ax = sim.x + Math.sin(sim.yaw) * 4;
    input.az = sim.z + Math.cos(sim.yaw) * 4;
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
      const due = timeLeft <= plan.blockLead + jumpChargeTime(BLOCK_JUMP_POWER) && timeLeft > -0.1;
      if (sim.charge === ChargeKind.Jump || (ready && due)) this.chargeJump(bot, timeLeft, plan.blockLead);
      return;
    }
    if (!sim.airActionUsed && sim.action === PlayerAction.None) input.buttons |= Buttons.SecondaryPressed;
  }

  private driveCover(bot: EnginePlayer, plan: TeamPlan): void {
    const e = this.engine;
    const side = bot.sim.side;
    if (bot.id === plan.attackerId && e.touchTeam === bot.team) {
      // Expected attacker: wait at the approach spot for the set.
      const homeX = formationPosition(this.engine.layout, side, bot.slot, this.spot).x;
      this.moveTo(bot, Math.sign(homeX || 1) * ATTACK_X, ATTACK_APPROACH_DEPTH * side, false);
      return;
    }
    const home = formationPosition(this.engine.layout, side, bot.slot, this.spot);
    const shiftX = Math.max(-1.5, Math.min(1.5, (e.ball.x - home.x) * 0.25));
    this.moveSpaced(bot, home.x + shiftX, home.z);
  }

  /**
   * Moves `target` so a bot gives a human room: the spot stays `spacing` away from them, and
   * while they stand in the way the bot heads for a point beside them first (around, not through).
   */
  private giveRoom(bot: EnginePlayer, human: EnginePlayer, target: Point2, spacing: number): void {
    const hx = human.sim.x;
    const hz = human.sim.z;
    let dx = target.x - hx;
    let dz = target.z - hz;
    let d = Math.hypot(dx, dz);
    if (d < spacing) {
      if (d < 1e-3) {
        dx = bot.sim.x - hx;
        dz = bot.sim.z - hz;
        d = Math.hypot(dx, dz) || 1;
      }
      target.x = hx + (dx / d) * spacing;
      target.z = hz + (dz / d) * spacing;
    }
    // The point of the bot's path closest to the human: inside the spacing means the human is in the way.
    const px = target.x - bot.sim.x;
    const pz = target.z - bot.sim.z;
    const lengthSq = px * px + pz * pz;
    if (lengthSq < 1e-6) return;
    const t = ((hx - bot.sim.x) * px + (hz - bot.sim.z) * pz) / lengthSq;
    if (t <= 0 || t >= 1) return;
    let ox = bot.sim.x + px * t - hx;
    let oz = bot.sim.z + pz * t - hz;
    const gap = Math.hypot(ox, oz);
    if (gap >= spacing) return;
    if (gap < 1e-3) {
      ox = -pz;
      oz = px;
    }
    const side = Math.hypot(ox, oz);
    target.x = hx + (ox / side) * (spacing + HUMAN_DETOUR_MARGIN);
    target.z = hz + (oz / side) * (spacing + HUMAN_DETOUR_MARGIN);
  }

  /** Non-urgent positioning that keeps a little room from teammates. */
  private moveSpaced(bot: EnginePlayer, x: number, z: number): void {
    let tx = x;
    let tz = z;
    for (const p of this.engine.players) {
      if (p === bot || p.team !== bot.team) continue;
      const dx = tx - p.sim.x;
      const dz = tz - p.sim.z;
      const d = Math.hypot(dx, dz);
      const spacing = p.isBot ? TEAMMATE_SPACING : HUMAN_SPACING;
      if (d >= spacing || d < 1e-3) continue;
      const push = (spacing - d) / d;
      tx += dx * push;
      tz += dz * push;
    }
    this.moveTo(bot, tx, tz, false);
  }

  private moveToHome(bot: EnginePlayer): void {
    const home = formationPosition(this.engine.layout, bot.sim.side, bot.slot, this.spot);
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

  /**
   * Serve contact: the ball (next tick) is in the zone and has reached this serve's timing, or it is
   * about to slip out of the zone (a grazing toss never gets there): hit it now. The ball moves down
   * through the zone, or up when the server falls past it faster than it drops.
   */
  private serveReady(bot: EnginePlayer, mem: BotMemory, kind: typeof HitKind.Bump | typeof HitKind.Spike): boolean {
    if (this.relativeOverlap(bot, kind, 1) < 0) return false;
    if (this.relativeOverlap(bot, kind, 2) < 0) return true;
    const b = this.engine.ball;
    const sim = bot.sim;
    const next = serveTiming(sim, kind, b.y + (b.vy * b.pace - sim.vy) * FIXED_DT);
    return next <= serveTiming(sim, kind, b.y) ? next <= mem.serveTiming : next >= mem.serveTiming;
  }

  /** Overlap of the ball with the zone `ticks` ahead, both moving at their current velocities. */
  private relativeOverlap(bot: EnginePlayer, kind: HitKind, ticks: number): number {
    const b = this.engine.ball;
    const sim = bot.sim;
    const t = FIXED_DT * ticks;
    const x = b.x + (b.vx * b.pace - sim.vx) * t;
    const y = b.y + (b.vy * b.pace - sim.vy) * t;
    const z = b.z + (b.vz * b.pace - sim.vz) * t;
    return hitZoneOverlap(sim, kind, x, y, z);
  }

  /** Let go of the set once the ball is well inside the set zone (on our side of the net). */
  private setReady(bot: EnginePlayer, mem: BotMemory): boolean {
    if (this.engine.ball.z * bot.sim.side < -0.2) return false;
    const overlap = this.nextTickOverlap(bot, HitKind.Set);
    if (overlap < 0) {
      mem.lastSetOverlap = 2;
      return false;
    }
    const leaving = overlap > mem.lastSetOverlap;
    mem.lastSetOverlap = overlap;
    return overlap <= SET_SWING_OVERLAP || leaving;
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
    const dt = FIXED_DT * b.pace;
    const nx = b.x + b.vx * dt;
    const ny = b.y + b.vy * dt;
    const nz = b.z + b.vz * dt;
    return hitZoneOverlap(bot.sim, kind, nx, ny, nz);
  }
}
