import {
  ARENA_HALF_LENGTH,
  ARENA_HALF_WIDTH,
  COURT_HALF_LENGTH,
  NET_PLAYER_GAP,
  SERVE_LINE_GAP,
} from '../constants/court.js';
import { PLAYER_GRAVITY } from '../constants/physics.js';
import {
  AIR_ACCEL,
  BUMP_ACTIVE_TIME,
  BUMP_COOLDOWN,
  BUMP_MOVE_FACTOR,
  BLOCK_MAX_TIME,
  DIVE_COOLDOWN,
  DIVE_FRICTION,
  DIVE_RECOVER_TIME,
  DIVE_SPEED,
  DIVE_TIME,
  EXHAUSTED_MAX_POWER,
  GROUND_ACCEL,
  GROUND_DECEL,
  JUMP_CHARGE_TIME,
  JUMP_VELOCITY_MAX,
  JUMP_VELOCITY_MIN,
  SET_ACTIVE_TIME,
  SET_CHARGE_TIME,
  SPIKE_ACTIVE_TIME,
  SPIKE_CHARGE_TIME,
  SPRINT_SPEED,
  WALK_SPEED,
} from '../constants/player.js';
import {
  BLOCK_COST,
  DIVE_COST,
  EXHAUSTION_RECOVER_THRESHOLD,
  IDLE_SPEED_THRESHOLD,
  JUMP_COST_MAX,
  JUMP_COST_MIN,
  SET_COST_MAX,
  SET_COST_MIN,
  SPIKE_COST_MAX,
  SPIKE_COST_MIN,
  SPRINT_DRAIN_PER_SECOND,
  STAMINA_MAX,
  STAMINA_REGEN_DELAY,
  STAMINA_REGEN_IDLE,
  STAMINA_REGEN_MOVING,
} from '../constants/stamina.js';
import { Buttons, type PlayerInput } from '../types/input.js';
import { ChargeKind, PlayerAction, PlayerEvent, ServeState, type PlayerSim } from '../types/player.js';
import type { CourtSide } from '../types/team.js';
import { lerp } from './math.js';

/** Seconds of holding for a full charge, and the button that charges, per charged action. */
const CHARGE_TIME: Record<ChargeKind, number> = {
  [ChargeKind.None]: 1,
  [ChargeKind.Jump]: JUMP_CHARGE_TIME,
  [ChargeKind.Spike]: SPIKE_CHARGE_TIME,
  [ChargeKind.Set]: SET_CHARGE_TIME,
};
const CHARGE_BUTTON: Record<ChargeKind, number> = {
  [ChargeKind.None]: 0,
  [ChargeKind.Jump]: Buttons.JumpHeld,
  [ChargeKind.Spike]: Buttons.PrimaryHeld,
  [ChargeKind.Set]: Buttons.SetHeld,
};

export function createPlayerSim(side: CourtSide): PlayerSim {
  return {
    x: 0,
    y: 0,
    z: side * 4,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: side < 0 ? 0 : Math.PI,
    aimX: 0,
    aimZ: 0,
    side,
    grounded: true,
    stamina: STAMINA_MAX,
    exhausted: false,
    staminaDelay: 0,
    action: PlayerAction.None,
    actionTime: 0,
    actionHit: false,
    airActionUsed: false,
    bumpCooldown: 0,
    diveCooldown: 0,
    charge: ChargeKind.None,
    chargeTime: 0,
    power: 0,
    serveState: ServeState.None,
  };
}

export function copyPlayerSim(from: PlayerSim, to: PlayerSim): PlayerSim {
  Object.assign(to, from);
  return to;
}

/** Instantly places a player (rally reset), clearing motion and actions but keeping stamina. */
export function teleportPlayer(p: PlayerSim, x: number, z: number, yaw: number): void {
  p.x = x;
  p.y = 0;
  p.z = z;
  p.vx = 0;
  p.vy = 0;
  p.vz = 0;
  p.yaw = yaw;
  p.aimX = x + Math.sin(yaw) * 5;
  p.aimZ = z + Math.cos(yaw) * 5;
  p.grounded = true;
  p.action = PlayerAction.None;
  p.actionTime = 0;
  p.actionHit = false;
  p.airActionUsed = false;
  p.bumpCooldown = 0;
  p.diveCooldown = 0;
  p.charge = ChargeKind.None;
  p.chargeTime = 0;
  p.power = 0;
}

/** Strength (0..1) the current charge would have if released now. */
export function chargePower(p: PlayerSim): number {
  if (p.charge === ChargeKind.None) return 0;
  const power = Math.min(1, p.chargeTime / CHARGE_TIME[p.charge]);
  return p.exhausted ? Math.min(power, EXHAUSTED_MAX_POWER) : power;
}

function setAction(p: PlayerSim, action: PlayerAction): void {
  p.action = action;
  p.actionTime = 0;
  p.actionHit = false;
}

function spendStamina(p: PlayerSim, amount: number): void {
  p.stamina = Math.max(0, p.stamina - amount);
  p.staminaDelay = STAMINA_REGEN_DELAY;
}

function expireAction(p: PlayerSim): void {
  switch (p.action) {
    case PlayerAction.Bump:
      if (p.actionTime >= BUMP_ACTIVE_TIME) setAction(p, PlayerAction.None);
      break;
    case PlayerAction.Spike:
      if (p.actionTime >= SPIKE_ACTIVE_TIME) setAction(p, PlayerAction.None);
      break;
    case PlayerAction.Set:
      if (p.actionTime >= SET_ACTIVE_TIME) setAction(p, PlayerAction.None);
      break;
    case PlayerAction.Block:
      if (p.actionTime >= BLOCK_MAX_TIME) setAction(p, PlayerAction.None);
      break;
    case PlayerAction.Dive:
      if (p.actionTime >= DIVE_TIME) setAction(p, PlayerAction.Recover);
      break;
    case PlayerAction.Recover:
      if (p.actionTime >= DIVE_RECOVER_TIME) setAction(p, PlayerAction.None);
      break;
  }
}

/** A jump charges on the ground, a spike in the air (once per jump) and a set on the ground. */
function canKeepCharging(p: PlayerSim): boolean {
  if (p.charge === ChargeKind.Spike) return !p.grounded && !p.airActionUsed;
  return p.grounded;
}

function chargeToStart(p: PlayerSim, buttons: number): ChargeKind {
  if (!p.grounded) {
    const canSpike = (buttons & Buttons.PrimaryHeld) !== 0 && !p.airActionUsed && p.action === PlayerAction.None;
    return canSpike ? ChargeKind.Spike : ChargeKind.None;
  }
  if (buttons & Buttons.JumpHeld) return ChargeKind.Jump;
  if (buttons & Buttons.SetHeld && p.action === PlayerAction.None) return ChargeKind.Set;
  return ChargeKind.None;
}

/** Fires the charged action with the power reached; stronger actions cost more stamina. */
function releaseCharge(p: PlayerSim): number {
  const kind = p.charge;
  const power = chargePower(p);
  p.charge = ChargeKind.None;
  p.chargeTime = 0;
  if (kind === ChargeKind.Jump) {
    if (p.action === PlayerAction.Bump || p.action === PlayerAction.Set) setAction(p, PlayerAction.None);
    p.vy = lerp(JUMP_VELOCITY_MIN, JUMP_VELOCITY_MAX, power);
    p.grounded = false;
    p.airActionUsed = false;
    p.power = power;
    spendStamina(p, lerp(JUMP_COST_MIN, JUMP_COST_MAX, power));
    return PlayerEvent.Jump;
  }
  if (p.action !== PlayerAction.None) return 0;
  p.power = power;
  if (kind === ChargeKind.Spike) {
    setAction(p, PlayerAction.Spike);
    p.airActionUsed = true;
    spendStamina(p, lerp(SPIKE_COST_MIN, SPIKE_COST_MAX, power));
    return PlayerEvent.Spike;
  }
  setAction(p, PlayerAction.Set);
  spendStamina(p, lerp(SET_COST_MIN, SET_COST_MAX, power));
  return PlayerEvent.Set;
}

/** Holding a button fills its charge; letting go fires the action. Returns PlayerEvent flags. */
function updateCharge(p: PlayerSim, buttons: number, dt: number, blocked: boolean): number {
  if (p.charge !== ChargeKind.None && (blocked || !canKeepCharging(p))) {
    p.charge = ChargeKind.None;
    p.chargeTime = 0;
  }
  if (blocked) return 0;
  if (p.charge === ChargeKind.None) p.charge = chargeToStart(p, buttons);
  if (p.charge === ChargeKind.None) return 0;
  if ((buttons & CHARGE_BUTTON[p.charge]) === 0) return releaseCharge(p);
  p.chargeTime = Math.min(p.chargeTime + dt, CHARGE_TIME[p.charge]);
  return 0;
}

function approachVelocity(p: PlayerSim, targetVx: number, targetVz: number, accel: number, dt: number): void {
  const dvx = targetVx - p.vx;
  const dvz = targetVz - p.vz;
  const delta = Math.hypot(dvx, dvz);
  const maxDelta = accel * dt;
  if (delta <= maxDelta || delta < 1e-9) {
    p.vx = targetVx;
    p.vz = targetVz;
    return;
  }
  const k = maxDelta / delta;
  p.vx += dvx * k;
  p.vz += dvz * k;
}

function clampToSide(p: PlayerSim): void {
  let minZ = p.side < 0 ? -ARENA_HALF_LENGTH : NET_PLAYER_GAP;
  let maxZ = p.side < 0 ? -NET_PLAYER_GAP : ARENA_HALF_LENGTH;
  if (p.serveState === ServeState.Tossed) {
    // The server must stay behind its own end line until the serve contact.
    const line = COURT_HALF_LENGTH + SERVE_LINE_GAP;
    if (p.side < 0) maxZ = -line;
    else minZ = line;
  }
  if (p.z < minZ) {
    p.z = minZ;
    if (p.vz < 0) p.vz = 0;
  } else if (p.z > maxZ) {
    p.z = maxZ;
    if (p.vz > 0) p.vz = 0;
  }
  if (p.x < -ARENA_HALF_WIDTH) {
    p.x = -ARENA_HALF_WIDTH;
    if (p.vx < 0) p.vx = 0;
  } else if (p.x > ARENA_HALF_WIDTH) {
    p.x = ARENA_HALF_WIDTH;
    if (p.vx > 0) p.vx = 0;
  }
}

/**
 * Advances one player by one fixed tick. Pure and deterministic so the client can predict
 * its own player with exactly the same rules the authoritative server applies.
 * Ball contacts are NOT resolved here (server only). Returns PlayerEvent flags.
 */
export function stepPlayer(p: PlayerSim, input: PlayerInput, dt: number): number {
  let events = 0;
  const buttons = input.buttons;
  p.aimX = input.ax;
  p.aimZ = input.az;

  p.actionTime += dt;
  p.bumpCooldown = Math.max(0, p.bumpCooldown - dt);
  p.diveCooldown = Math.max(0, p.diveCooldown - dt);
  expireAction(p);

  let mx = input.mx;
  let mz = input.mz;
  const moveLength = Math.hypot(mx, mz);
  if (moveLength > 1) {
    mx /= moveLength;
    mz /= moveLength;
  }
  const moving = moveLength > 0.05;
  const holding = p.serveState === ServeState.Holding;
  const busy = p.action === PlayerAction.Dive || p.action === PlayerAction.Recover;

  events |= updateCharge(p, buttons, dt, holding || busy);

  if (buttons & Buttons.PrimaryPressed) {
    if (holding) {
      events |= PlayerEvent.TossRequest;
    } else if (!busy && p.grounded && p.action === PlayerAction.None && p.bumpCooldown <= 0) {
      setAction(p, PlayerAction.Bump);
      p.bumpCooldown = BUMP_COOLDOWN;
      events |= PlayerEvent.Bump;
    }
  }

  if (buttons & Buttons.SecondaryPressed && !holding && !busy) {
    if (p.grounded) {
      const canDive =
        (p.action === PlayerAction.None || p.action === PlayerAction.Bump) &&
        p.diveCooldown <= 0 &&
        !p.exhausted &&
        p.stamina >= DIVE_COST;
      if (canDive) {
        let dx = Math.sin(p.yaw);
        let dz = Math.cos(p.yaw);
        if (moving) {
          const len = Math.hypot(mx, mz);
          dx = mx / len;
          dz = mz / len;
        }
        p.vx = dx * DIVE_SPEED;
        p.vz = dz * DIVE_SPEED;
        p.yaw = Math.atan2(dx, dz);
        setAction(p, PlayerAction.Dive);
        p.diveCooldown = DIVE_COOLDOWN;
        spendStamina(p, DIVE_COST);
        events |= PlayerEvent.Dive;
      }
    } else if (!p.airActionUsed && p.action === PlayerAction.None) {
      setAction(p, PlayerAction.Block);
      p.airActionUsed = true;
      spendStamina(p, BLOCK_COST);
      events |= PlayerEvent.Block;
    }
  }

  // Horizontal motion.
  if (p.action === PlayerAction.Dive) {
    const speed = Math.hypot(p.vx, p.vz);
    const newSpeed = Math.max(0, speed - DIVE_FRICTION * dt);
    const k = speed > 1e-9 ? newSpeed / speed : 0;
    p.vx *= k;
    p.vz *= k;
  } else if (holding || p.action === PlayerAction.Recover) {
    approachVelocity(p, 0, 0, GROUND_DECEL, dt);
  } else {
    const sprinting = (buttons & Buttons.Sprint) !== 0 && moving && p.grounded && !p.exhausted && p.stamina > 0;
    let maxSpeed = sprinting ? SPRINT_SPEED : WALK_SPEED;
    if (p.action === PlayerAction.Bump || p.action === PlayerAction.Set) maxSpeed *= BUMP_MOVE_FACTOR;
    const accel = p.grounded ? (moving ? GROUND_ACCEL : GROUND_DECEL) : AIR_ACCEL;
    approachVelocity(p, mx * maxSpeed, mz * maxSpeed, accel, dt);
    if (sprinting) spendStamina(p, SPRINT_DRAIN_PER_SECOND * dt);
  }

  if (!p.grounded) p.vy -= PLAYER_GRAVITY * dt;

  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.z += p.vz * dt;

  if (!p.grounded && p.y <= 0) {
    p.grounded = true;
    if (p.action === PlayerAction.Spike || p.action === PlayerAction.Block) setAction(p, PlayerAction.None);
    events |= PlayerEvent.Land;
  }
  if (p.grounded) {
    p.y = 0;
    p.vy = 0;
  }
  clampToSide(p);

  // Face the aim point (unless committed to a dive).
  if (p.action !== PlayerAction.Dive && p.action !== PlayerAction.Recover) {
    const dx = p.aimX - p.x;
    const dz = p.aimZ - p.z;
    if (dx * dx + dz * dz > 0.0625) p.yaw = Math.atan2(dx, dz);
  }

  // Stamina regeneration and exhaustion.
  if (p.staminaDelay > 0) {
    p.staminaDelay = Math.max(0, p.staminaDelay - dt);
  } else if (p.grounded && p.action !== PlayerAction.Dive) {
    const speed = Math.hypot(p.vx, p.vz);
    const rate = speed < IDLE_SPEED_THRESHOLD ? STAMINA_REGEN_IDLE : STAMINA_REGEN_MOVING;
    p.stamina = Math.min(STAMINA_MAX, p.stamina + rate * dt);
  }
  if (p.stamina <= 0) {
    p.stamina = 0;
    if (!p.exhausted) {
      p.exhausted = true;
      events |= PlayerEvent.Exhausted;
    }
  } else if (p.exhausted && p.stamina >= EXHAUSTION_RECOVER_THRESHOLD) {
    p.exhausted = false;
  }

  return events;
}
