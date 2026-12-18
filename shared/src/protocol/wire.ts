import { BUTTONS_MASK, type InputWire, type PlayerInput } from '../types/input.js';
import { HitKind, type TouchEvent } from '../types/hit.js';
import type { ChargeKind, PlayerAction, PlayerSim, ServeState } from '../types/player.js';
import type { CourtSide } from '../types/team.js';

const MAX_AIM_COORD = 40;
const MAX_INPUTS_PER_MESSAGE = 16;
const SELF_STATE_LENGTH = 22;
const HIT_KINDS: ReadonlySet<number> = new Set(Object.values(HitKind));

function finiteOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

export function encodeInput(input: PlayerInput): InputWire {
  return [input.seq, input.mx, input.mz, input.ax, input.az, input.buttons];
}

/**
 * Validates and sanitizes one untrusted wire input into `out`.
 * The client runs its own inputs through this too, so prediction sees exactly what the server sees.
 */
export function decodeInput(wire: unknown, out: PlayerInput): boolean {
  if (!Array.isArray(wire) || wire.length !== 6) return false;
  const seq = wire[0];
  if (typeof seq !== 'number' || !Number.isInteger(seq) || seq < 0) return false;
  out.seq = seq;
  out.mx = clamp(finiteOr(wire[1], 0), -1, 1);
  out.mz = clamp(finiteOr(wire[2], 0), -1, 1);
  out.ax = clamp(finiteOr(wire[3], 0), -MAX_AIM_COORD, MAX_AIM_COORD);
  out.az = clamp(finiteOr(wire[4], 0), -MAX_AIM_COORD, MAX_AIM_COORD);
  out.buttons = Math.trunc(finiteOr(wire[5], 0)) & BUTTONS_MASK;
  return true;
}

/** Messages carry a small batch of inputs; anything else is rejected. */
export function isInputBatch(payload: unknown): payload is unknown[] {
  return Array.isArray(payload) && payload.length > 0 && payload.length <= MAX_INPUTS_PER_MESSAGE;
}

const FLAG_GROUNDED = 1;
const FLAG_EXHAUSTED = 2;
const FLAG_ACTION_HIT = 4;
const FLAG_AIR_ACTION_USED = 8;

/** Full player state sent only to its owner for reconciliation: [ack, ...sim fields]. */
export function encodeSelfState(ack: number, p: PlayerSim): number[] {
  const flags =
    (p.grounded ? FLAG_GROUNDED : 0) |
    (p.exhausted ? FLAG_EXHAUSTED : 0) |
    (p.actionHit ? FLAG_ACTION_HIT : 0) |
    (p.airActionUsed ? FLAG_AIR_ACTION_USED : 0);
  return [
    ack,
    p.x,
    p.y,
    p.z,
    p.vx,
    p.vy,
    p.vz,
    p.yaw,
    p.aimX,
    p.aimZ,
    p.side,
    p.stamina,
    p.staminaDelay,
    p.action,
    p.actionTime,
    p.bumpCooldown,
    p.diveCooldown,
    p.charge,
    p.chargeTime,
    p.power,
    p.serveState,
    flags,
  ];
}

/** Writes a decoded self state into `out` and returns the acknowledged input sequence (or -1). */
export function decodeSelfState(data: unknown, out: PlayerSim): number {
  if (!Array.isArray(data) || data.length !== SELF_STATE_LENGTH) return -1;
  const d = data as number[];
  out.x = d[1];
  out.y = d[2];
  out.z = d[3];
  out.vx = d[4];
  out.vy = d[5];
  out.vz = d[6];
  out.yaw = d[7];
  out.aimX = d[8];
  out.aimZ = d[9];
  out.side = d[10] as CourtSide;
  out.stamina = d[11];
  out.staminaDelay = d[12];
  out.action = d[13] as PlayerAction;
  out.actionTime = d[14];
  out.bumpCooldown = d[15];
  out.diveCooldown = d[16];
  out.charge = d[17] as ChargeKind;
  out.chargeTime = d[18];
  out.power = d[19];
  out.serveState = d[20] as ServeState;
  const flags = d[21];
  out.grounded = (flags & FLAG_GROUNDED) !== 0;
  out.exhausted = (flags & FLAG_EXHAUSTED) !== 0;
  out.actionHit = (flags & FLAG_ACTION_HIT) !== 0;
  out.airActionUsed = (flags & FLAG_AIR_ACTION_USED) !== 0;
  return d[0];
}

export function encodeTouchEvent(event: TouchEvent): number[] {
  return [event.tick, event.kind, event.team, event.x, event.y, event.z];
}

/** Decodes a server touch broadcast into `out`; returns false for malformed payloads. */
export function decodeTouchEvent(data: unknown, out: TouchEvent): boolean {
  if (!Array.isArray(data) || data.length !== 6 || !data.every((v) => typeof v === 'number' && Number.isFinite(v))) {
    return false;
  }
  const kind = data[1] as number;
  if (!HIT_KINDS.has(kind)) return false;
  out.tick = data[0] as number;
  out.kind = kind as HitKind;
  out.team = data[2] as number;
  out.x = data[3] as number;
  out.y = data[4] as number;
  out.z = data[5] as number;
  return true;
}
