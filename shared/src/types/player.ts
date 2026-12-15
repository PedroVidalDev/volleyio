import type { CourtSide } from './team.js';

export const PlayerAction = {
  None: 0,
  Bump: 1,
  Spike: 2,
  Block: 3,
  Dive: 4,
  Recover: 5,
} as const;
export type PlayerAction = (typeof PlayerAction)[keyof typeof PlayerAction];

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
  jumpBoostTime: number;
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
} as const;
