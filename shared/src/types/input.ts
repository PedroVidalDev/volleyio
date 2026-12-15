/** Button bitmask carried by every input snapshot. "Pressed" bits are edges latched for one tick. */
export const Buttons = {
  Sprint: 1,
  JumpHeld: 2,
  JumpPressed: 4,
  PrimaryPressed: 8, // LMB: bump on the ground, spike in the air, toss/serve
  SecondaryPressed: 16, // RMB: dive on the ground, block in the air
} as const;
export const BUTTONS_MASK = 31;

/** One fixed tick worth of player intent. Bots produce the same structure as humans. */
export interface PlayerInput {
  seq: number;
  /** World-space move direction, length <= 1 (analog magnitude allowed). */
  mx: number;
  mz: number;
  /** Aim target on the ground: where the next touch should send the ball. */
  ax: number;
  az: number;
  buttons: number;
}

/** Compact wire format for inputs: [seq, mx, mz, ax, az, buttons]. */
export type InputWire = [number, number, number, number, number, number];
