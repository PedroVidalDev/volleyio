/** Ground movement (m/s and m/s²). */
export const WALK_SPEED = 5.6;
export const SPRINT_SPEED = 8.2;
export const GROUND_ACCEL = 48;
export const GROUND_DECEL = 56;
export const AIR_ACCEL = 10;
export const BUMP_MOVE_FACTOR = 0.7;

/**
 * Charged actions: hold the button to fill the charge, release to act. Power (0..1) is the held
 * time over the full-charge time; exhausted players only get a weak charge.
 */
export const JUMP_CHARGE_TIME = 0.45;
export const SPIKE_CHARGE_TIME = 0.4;
export const SET_CHARGE_TIME = 0.7;
export const EXHAUSTED_MAX_POWER = 0.25;

/** Take-off speed from the weakest to the fullest jump (about 0.75 m to 2.2 m high). */
export const JUMP_VELOCITY_MIN = 5.6;
export const JUMP_VELOCITY_MAX = 9.6;

/** Action windows (seconds) — how long a hit zone stays active after the button press. */
export const BUMP_ACTIVE_TIME = 0.3;
export const BUMP_COOLDOWN = 0.42;
export const SPIKE_ACTIVE_TIME = 0.24;
export const SET_ACTIVE_TIME = 0.3;
export const BLOCK_MAX_TIME = 0.9;

/** Dive (peixinho): fast slide + recovery frames + short cooldown. */
export const DIVE_SPEED = 9.5;
export const DIVE_FRICTION = 12;
export const DIVE_TIME = 0.42;
export const DIVE_ACTIVE_TIME = 0.38;
export const DIVE_RECOVER_TIME = 0.38;
export const DIVE_COOLDOWN = 1;

/** Hit zones relative to the player feet (forward = facing direction). */
export const BUMP_ZONE = { forward: 0.45, up: 1.0, radius: 1.25 } as const;
export const SPIKE_ZONE = { forward: 0.35, up: 2.25, radius: 0.95 } as const;
export const DIVE_ZONE = { forward: 0.9, up: 0.45, radius: 1.15 } as const;
/** Overhead set: hands just above the forehead. */
export const SET_ZONE = { forward: 0.3, up: 1.95, radius: 0.95 } as const;
/** Block is an axis-aligned box above the head, pushed slightly toward the net. */
export const BLOCK_ZONE = { towardNet: 0.2, up: 2.3, halfX: 0.7, halfY: 0.5, halfZ: 0.45 } as const;
/**
 * A ball met by the middle of the hands (block well placed and well timed) is stuffed into the
 * attacker's court, however hard the spike. The outer part of the hands only deflects it up (soft
 * block), or is beaten by a strong spike.
 */
export const BLOCK_SOFT_THRESHOLD = 0.5;

/** Hit outcomes. */
export const BUMP_APEX_BASE = 4.6;
export const BUMP_APEX_PER_METER = 0.14;
export const BUMP_APEX_MAX = 7.2;
export const BUMP_MAX_DISTANCE = 15;
export const DIG_APEX = 4.2;
export const DIG_MAX_DISTANCE = 8;
/** Spike speed from the weakest to the fullest swing. */
export const SPIKE_SPEED_MIN = 12;
export const SPIKE_SPEED_MAX = 26;
export const SPIKE_MIN_DISTANCE = 1.5;
export const SPIKE_MAX_DISTANCE = 18;
export const BLOCK_REBOUND_BASE = 3;
export const BLOCK_REBOUND_FACTOR = 0.35;
/** Share of the spike's speed a soft block keeps: the harder the spike, the deeper the deflection. */
export const SOFT_BLOCK_SPEED_KEPT = 0.18;
/**
 * A spike at least this strong goes through a block that meets it with the edge of the hands:
 * slowed and pushed off line, but not stopped.
 */
export const BLOCK_BREAK_FORCE = 0.75;
export const BEATEN_BLOCK_SPEED_KEPT = 0.65;
export const BEATEN_BLOCK_DEFLECTION = 3;
/**
 * Hard balls (spikes, jump serves) are hard to pass when tired: below this stamina a bump, dig or set
 * of a hard ball flies off line (up to this angle, in radians) and long, worse the harder and the
 * more tired. Rested players pass them cleanly.
 */
export const STEADY_RECEIVE_STAMINA = 60;
export const SHANK_MAX_ANGLE = 1.3;
export const SHANK_MAX_STRETCH = 0.5;
/**
 * Set: a quick tap of E is the usual high set, a full parabola that comes down on the aim point. The
 * longer E is held, the lower and faster the ball flies and the higher it crosses the aim point: a full
 * charge peaks just above the hands and passes the aim at spike height, straight into the attacker's swing.
 */
export const SET_APEX_HIGH = 8;
export const SET_APEX_FAST = 3.4;
export const SET_FAST_PASS_HEIGHT = 3;
export const SET_MAX_DISTANCE = 9;

/** Serve. */
export const TOSS_UP_SPEED = 6.6;
export const TOSS_FORWARD_SPEED = 0.35;
export const FLOAT_SERVE_APEX = 4.3;
/** Jump serve speed from the weakest to the fullest swing. */
export const JUMP_SERVE_SPEED_MIN = 12;
export const JUMP_SERVE_SPEED_MAX = 21;
/**
 * Serve timing: where the ball sits in the hit zone at contact decides where the serve goes. Met near
 * the zone center (within SERVE_SWEET_SPOT of the reach, up or down, and sideways) it lands on the aim.
 * Met high in the zone (a float serve hit early) it flies long; low (late) it falls short, a jump serve
 * into the net; off to a side, it drifts that way. The miss grows from the sweet spot to the edge of
 * the zone, where it reaches these distances (meters). A harder jump serve misses farther: from
 * JUMP_SERVE_MISS_SCALE_MIN times the distances on the weakest swing to _MAX on the fullest.
 */
export const SERVE_SWEET_SPOT = 0.3;
export const FLOAT_SERVE_MISS = { long: 7, short: 9, side: 3 } as const;
export const JUMP_SERVE_MISS = { long: 6, short: 6, side: 3 } as const;
export const JUMP_SERVE_MISS_SCALE_MIN = 0.7;
export const JUMP_SERVE_MISS_SCALE_MAX = 1.3;
