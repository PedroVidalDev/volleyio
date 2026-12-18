/**
 * Button bitmask carried by every input snapshot. "Pressed" bits are edges latched for one tick;
 * "Held" bits charge an action that fires when the button is released (hold and release).
 */
export const Buttons = {
  Sprint: 1,
  JumpHeld: 2, // Space: charge the jump, take off on release
  PrimaryPressed: 4, // LMB click: bump on the ground, toss the serve
  PrimaryHeld: 8, // LMB held in the air: charge the spike, hit on release
  SecondaryPressed: 16, // RMB: dive on the ground, block in the air
  SetHeld: 32, // E: charge the set, set on release
} as const;
export const BUTTONS_MASK = 63;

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
