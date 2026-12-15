export const TEAM_SIZE = 4;
export const MAX_TOUCHES = 3;
export const POINTS_TO_WIN = 15;
export const WIN_BY = 2;

/** Pauses between game phases (seconds). */
export const POINT_PAUSE_SECONDS = 2.4;
export const MATCH_START_DELAY_SECONDS = 1.5;

/**
 * 2-2 formation per team, by rotation slot. `depth` is the distance from the net.
 * Slots: 0 front-left, 1 front-right, 2 back-left, 3 back-right (server).
 * "Left/right" are from the team's own point of view facing the net.
 */
export const FORMATION: ReadonlyArray<{ readonly x: number; readonly depth: number }> = [
  { x: -2.3, depth: 2.2 },
  { x: 2.3, depth: 2.2 },
  { x: -2.3, depth: 6.4 },
  { x: 2.3, depth: 6.4 },
];
export const FRONT_ROW_SLOTS: ReadonlyArray<number> = [0, 1];
export const SERVER_SLOT = 3;
export const SERVE_POSITION = { x: 2.4, depth: 10.2 } as const;

/** Clockwise rotation on side-out: slot -> next slot (front-right goes back to serve). */
export const ROTATION_NEXT_SLOT: ReadonlyArray<number> = [1, 3, 0, 2];

/** Colyseus room type name registered by the server. */
export const ROOM_NAME = 'volley';
