/** Kind of ball contact a player can make, derived from the active action. */
export const HitKind = {
  Bump: 0, // ground pass (also the float serve)
  Spike: 1, // in-air attack (also the jump serve)
  Block: 2, // in-air block at the net, does not count as a touch
  Dig: 3, // dive save
  Set: 4, // overhead set (E), as high as its charge
} as const;
export type HitKind = (typeof HitKind)[keyof typeof HitKind];

/** A ball touch as seen by clients (effects/audio); never used for game rules. */
export interface TouchEvent {
  tick: number;
  kind: HitKind;
  team: number;
  x: number;
  y: number;
  z: number;
}
