/**
 * Court geometry (meters). The net sits on the plane z = 0.
 * Team A (blue) defends the z < 0 half, Team B (orange) the z > 0 half.
 */
export const COURT_HALF_WIDTH = 5; // x axis, 10m wide (a bit roomier than the official 9m)
export const COURT_HALF_LENGTH = 10; // z axis, 20m long (10m per side)
export const ATTACK_LINE_DISTANCE = 3.3; // distance from the net to the attack line

export const NET_HEIGHT = 2.43;
export const NET_BAND_HEIGHT = 1; // visual height of the mesh band below the top tape
export const NET_HALF_WIDTH = 5.5; // net extends 0.5m past each sideline
export const ANTENNA_HEIGHT = 0.8; // antenna length above the net top

/** Free zone the players are allowed to roam in. */
export const ARENA_HALF_WIDTH = 10;
export const ARENA_HALF_LENGTH = 16;

/** Players can never get closer than this to the net plane. */
export const NET_PLAYER_GAP = 0.35;

/** Serving players stay behind the end line until they hit the serve. */
export const SERVE_LINE_GAP = 0.25;
