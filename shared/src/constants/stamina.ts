export const STAMINA_MAX = 100;

/** Costs (one-shot) and drains (per second). */
export const SPRINT_DRAIN_PER_SECOND = 17;
export const JUMP_COST = 7;
export const JUMP_BOOST_DRAIN_PER_SECOND = 40;
export const SPIKE_COST = 6;
export const BLOCK_COST = 6;
export const DIVE_COST = 22;

/** Regeneration kicks in after a short delay without intense actions. */
export const STAMINA_REGEN_DELAY = 0.7;
export const STAMINA_REGEN_IDLE = 30;
export const STAMINA_REGEN_MOVING = 20;
export const IDLE_SPEED_THRESHOLD = 0.6;

/** At 0 stamina the player becomes exhausted until regenerating this much. */
export const EXHAUSTION_RECOVER_THRESHOLD = 30;
