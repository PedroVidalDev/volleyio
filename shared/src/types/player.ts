import type { CourtSide } from './team.js';

export const PlayerAction = {
  None: 0,
  Bump: 1,
  Spike: 2,
  Block: 3,
  Dive: 4,
  Recover: 5,
  Set: 6,
} as const;
export type PlayerAction = (typeof PlayerAction)[keyof typeof PlayerAction];

/** What a held button is charging: the action fires on release, as strong as the charge. */
export const ChargeKind = {
  None: 0,
  Jump: 1,
  Spike: 2,
  Set: 3,
} as const;
export type ChargeKind = (typeof ChargeKind)[keyof typeof ChargeKind];

export const ServeState = {
  None: 0,
  Holding: 1, // frozen at the service spot, LMB tosses
  Tossed: 2, // ball in the air, server must stay behind the end line until contact
} as const;
export type ServeState = (typeof ServeState)[keyof typeof ServeState];

/** Full deterministic state of one player body, simulated identically on server and client. */
export interface PlayerSim {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  aimX: number;
  aimZ: number;
  side: CourtSide;
  grounded: boolean;
  stamina: number;
  exhausted: boolean;
  staminaDelay: number;
  action: PlayerAction;
  actionTime: number;
  actionHit: boolean;
  airActionUsed: boolean;
  bumpCooldown: number;
  diveCooldown: number;
  charge: ChargeKind;
  /** Seconds the charging button has been held (capped at a full charge). */
  chargeTime: number;
  /** Strength (0..1) of the last charged action: the jump, then the spike or set it leads to. */
  power: number;
  serveState: ServeState;
}

/** Event flags returned by stepPlayer, used for SFX/visual feedback and serve tosses. */
export const PlayerEvent = {
  Jump: 1,
  Bump: 2,
  Spike: 4,
  Block: 8,
  Dive: 16,
  TossRequest: 32,
  Exhausted: 64,
  Land: 128,
  Set: 256,
} as const;
