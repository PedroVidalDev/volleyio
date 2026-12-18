/** Mutable per-player render state, written by MatchRuntime every frame and read inside useFrame. */
export interface MatchRuntimeOptions {
  spectator?: boolean;
}

export interface RenderPlayer {
  readonly id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  action: number;
  /** Seconds since `action` started (local clock). */
  actionTime: number;
  /** Smoothed horizontal speed in m/s (drives the run cycle). */
  speed: number;
  /** Smoothed horizontal world velocity (drives directional run / shuffle / backpedal cycles). */
  vx: number;
  vz: number;
  grounded: boolean;
  holdingBall: boolean;
  /** This player is serving (holding or tossed, not hit yet): the ground swing is an overhand serve. */
  serving: boolean;
  exhausted: boolean;
}

/** The team celebrating a point (or the match win): read by the rigs and the confetti. */
export interface Celebration {
  /** Celebrating team, or -1 when no one is. */
  team: number;
  /** Seconds since the point showed on screen (negative while the rendered ball is still in play). */
  time: number;
  /** Goes up on every new celebration, so effects can tell a new point from the same one. */
  serial: number;
}

/** Static roster info: changes only when players join/leave, so React can render rigs from it. */
export interface RosterEntry {
  id: string;
  name: string;
  team: number;
  isBot: boolean;
  isLocal: boolean;
}

/** What the local player is charging right now (read by the power ring). */
export interface LocalCharge {
  active: boolean;
  /** 0..1: strength the action would have if released now (kept after release for the fade-out). */
  power: number;
}

export interface AimPoint {
  x: number;
  z: number;
}
