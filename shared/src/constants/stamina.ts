export const STAMINA_MAX = 100;

/**
 * Costs (one-shot) and drains (per second). Stamina is a budget, not a formality: two seconds of
 * sprint into a full jump and a full spike spend about 85, and it comes back slowly, so nobody can
 * sprint, jump and hit at full power on every ball.
 */
export const SPRINT_DRAIN_PER_SECOND = 24;
export const BLOCK_COST = 10;
export const DIVE_COST = 28;
/** Charged actions cost more the stronger they are: from the weakest to the fullest charge. */
export const JUMP_COST_MIN = 8;
export const JUMP_COST_MAX = 20;
export const SPIKE_COST_MIN = 6;
export const SPIKE_COST_MAX = 16;
export const SET_COST_MIN = 2;
export const SET_COST_MAX = 8;

/** Regeneration kicks in after a delay without intense actions: empty to full takes about 8 s standing. */
export const STAMINA_REGEN_DELAY = 1.2;
export const STAMINA_REGEN_IDLE = 12;
export const STAMINA_REGEN_MOVING = 6;
export const IDLE_SPEED_THRESHOLD = 0.6;

/** At 0 stamina the player becomes exhausted until regenerating this much. */
export const EXHAUSTION_RECOVER_THRESHOLD = 30;
