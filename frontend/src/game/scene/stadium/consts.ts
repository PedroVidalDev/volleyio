/**
 * Stadium bowl around the court (metres). The inner edge clears every camera position: players
 * reach |x| 10 / |z| 16 and the third-person camera trails 5.4 m behind them.
 */
export const INNER_HALF_WIDTH = 15.6;
export const INNER_HALF_LENGTH = 22.5;
export const CORNER_RADIUS = 7;
export const TIER_COUNT = 9;
export const TIER_DEPTH = 1.05;
export const TIER_RISE = 0.48;
export const TIER_BEVEL = 0.07;
/** Spacing of the points that outline the bowl (dense enough for smooth curves and colours). */
export const PATH_STEP = 0.8;
export const BOWL_DEPTH = TIER_COUNT * TIER_DEPTH;
export const BOWL_HEIGHT = TIER_COUNT * TIER_RISE;

export const WALL_THICKNESS = 0.6;
export const WALL_EXTRA_HEIGHT = 1.6;
export const LIGHT_STRIP_HEIGHT = 0.16;

/**
 * Seat colours per section: [riser, tread] for even and odd tiers. Fans sit behind their team
 * (blue: z < 0, orange: z > 0) with a neutral section at the net line on both long sides.
 */
export const NEUTRAL_SECTION_HALF_LENGTH = 3.5;
export const SECTION_COLORS = {
  teamA: [
    ['#3d8bff', '#a9cbff'],
    ['#2c6fe0', '#93bdff'],
  ],
  teamB: [
    ['#ff8a3d', '#ffc7a1'],
    ['#ec6d24', '#ffb688'],
  ],
  neutral: [
    ['#ffd23f', '#fff0b8'],
    ['#f2bd1d', '#ffe796'],
  ],
} as const;
export const WALL_COLOR = '#2a2f55';
export const LIGHT_STRIP_COLOR = '#fff4cf';
export const FLOOR_COLOR = '#3a5ca6';
export const GROUND_COLOR = '#79c96a';

export const SEAT_SPACING = 0.8;
export const EMPTY_SEAT_CHANCE = 0.28;
/** Seats sit a bit behind the middle of each tread. */
export const SEAT_INSET = 0.55;
export const SHIRT_COLORS = {
  teamA: ['#3d8bff', '#2563eb', '#7cb4ff', '#ffffff'],
  teamB: ['#ff8a3d', '#c2410c', '#ffb27a', '#ffffff'],
  neutral: ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#c77dff', '#ff9f43', '#ffffff'],
} as const;
export const SKIN_COLORS = ['#ffd9bd', '#f3c28f', '#c98b5a', '#8d5a3b'];
export const CROWD_BOB_HEIGHT = 0.14;
/** A stadium wave ("ola") runs around the bowl once every this many seconds. */
export const WAVE_PERIOD_SECONDS = 24;
export const WAVE_LIFT = 0.45;

/** LED advertising boards in front of the first tier. */
export const BOARD_INSET = 0.4;
export const BOARD_HEIGHT = 0.9;
/** Metres of board per repetition of the board texture (keeps the texture's 16:1 aspect). */
export const BOARD_REPEAT_LENGTH = BOARD_HEIGHT * 16;
export const BOARD_SCROLL_SPEED = 0.035;

export const TOWER_HEIGHT = 21;
/** How far past the bowl's outer corner the floodlight towers stand. */
export const TOWER_OUTSET = 2.5;
