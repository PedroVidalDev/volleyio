/** Fixed simulation rate shared by the authoritative server and client prediction. */
export const TICK_RATE = 60;
export const FIXED_DT = 1 / TICK_RATE;

/** Ball tuning (arcade: big, readable ball with a slightly floaty arc). */
export const BALL_RADIUS = 0.17;
export const BALL_GRAVITY = 10;
export const BALL_MAX_SPEED = 30;
export const NET_BODY_RESTITUTION = 0.3;
export const NET_TAPE_RESTITUTION = 0.45;

/** Max ticks simulated ahead when predicting where the ball lands (6s). */
export const MAX_PREDICTION_TICKS = 360;

/** Player body tuning. */
export const PLAYER_GRAVITY = 21;
export const PLAYER_RADIUS = 0.35;
export const PLAYER_HEIGHT = 1.85;
