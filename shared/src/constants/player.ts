/** Ground movement (m/s and m/s²). */
export const WALK_SPEED = 5.6;
export const SPRINT_SPEED = 8.2;
export const GROUND_ACCEL = 48;
export const GROUND_DECEL = 56;
export const AIR_ACCEL = 10;
export const BUMP_MOVE_FACTOR = 0.7;

/** Jump: tap for a standard jump, hold to keep boosting during the first instants of the ascent. */
export const JUMP_VELOCITY = 6.2;
export const JUMP_BOOST_WINDOW = 0.22;
export const JUMP_BOOST_ACCEL = 10;

/** Action windows (seconds) — how long a hit zone stays active after the button press. */
export const BUMP_ACTIVE_TIME = 0.3;
export const BUMP_COOLDOWN = 0.42;
export const SPIKE_ACTIVE_TIME = 0.24;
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
/** Block is an axis-aligned box above the head, pushed slightly toward the net. */
export const BLOCK_ZONE = { towardNet: 0.2, up: 2.3, halfX: 0.7, halfY: 0.5, halfZ: 0.45 } as const;
/** Contacts on the outer part of the block zone deflect up (soft block) instead of stuffing the ball. */
export const BLOCK_SOFT_THRESHOLD = 0.5;

/** Hit outcomes. */
export const BUMP_APEX_BASE = 4.6;
export const BUMP_APEX_PER_METER = 0.14;
export const BUMP_APEX_MAX = 7.2;
export const BUMP_MAX_DISTANCE = 15;
export const DIG_APEX = 4.2;
export const DIG_MAX_DISTANCE = 8;
export const SPIKE_SPEED = 18;
export const SPIKE_MIN_DISTANCE = 1.5;
export const SPIKE_MAX_DISTANCE = 18;
export const BLOCK_REBOUND_BASE = 3;
export const BLOCK_REBOUND_FACTOR = 0.35;

/** Serve. */
export const TOSS_UP_SPEED = 6.6;
export const TOSS_FORWARD_SPEED = 0.35;
export const FLOAT_SERVE_APEX = 4.3;
export const JUMP_SERVE_SPEED = 16;
