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

/** Static roster info: changes only when players join/leave, so React can render rigs from it. */
export interface RosterEntry {
  id: string;
  name: string;
  team: number;
  isBot: boolean;
  isLocal: boolean;
}

export interface AimPoint {
  x: number;
  z: number;
}
