export const MAX_TOUCHES = 3;
export const POINTS_TO_WIN = 15;
export const WIN_BY = 2;

/** Pauses between game phases (seconds). */
export const POINT_PAUSE_SECONDS = 2.4;
export const MATCH_START_DELAY_SECONDS = 1.5;

/** Supported formats: 2v2, 3v3 and 4v4 on the same court. */
export const TEAM_SIZES = [2, 3, 4] as const;
export type TeamSize = (typeof TEAM_SIZES)[number];
export const MAX_TEAM_SIZE = 4;
export const DEFAULT_TEAM_SIZE: TeamSize = 4;

export function isTeamSize(value: unknown): value is TeamSize {
  return TEAM_SIZES.includes(value as TeamSize);
}

/** Where each rotation slot stands, who attacks from the front, who serves and how slots rotate. */
export interface TeamLayout {
  /** `depth` is the distance from the net; x is from the team's own view facing the net. */
  readonly formation: ReadonlyArray<{ readonly x: number; readonly depth: number }>;
  readonly frontRow: ReadonlyArray<number>;
  readonly serverSlot: number;
  /** Clockwise rotation on side-out: slot -> next slot (the front-right player goes back to serve). */
  readonly rotation: ReadonlyArray<number>;
}

/**
 * 4v4 is a 2-2 formation. `depth` is the distance from the net.
 * Slots: 0 front-left, 1 front-right, 2 back-left, 3 back-right (server).
 * "Left/right" are from the team's own point of view facing the net.
 */
export const TEAM_LAYOUTS: Record<TeamSize, TeamLayout> = {
  4: {
    formation: [
      { x: -2.55, depth: 2.45 },
      { x: 2.55, depth: 2.45 },
      { x: -2.55, depth: 7.1 },
      { x: 2.55, depth: 7.1 },
    ],
    frontRow: [0, 1],
    serverSlot: 3,
    rotation: [1, 3, 0, 2],
  },
  // 3v3: two at the net, one deep. Slots: 0 front-left, 1 front-right, 2 back (server).
  3: {
    formation: [
      { x: -2.65, depth: 2.55 },
      { x: 2.65, depth: 2.55 },
      { x: 0, depth: 6.9 },
    ],
    frontRow: [0, 1],
    serverSlot: 2,
    rotation: [1, 2, 0],
  },
  // 2v2 (beach style): side by side mid-court, both attack. Slot 1 serves.
  2: {
    formation: [
      { x: -2.35, depth: 4.9 },
      { x: 2.35, depth: 4.9 },
    ],
    frontRow: [0, 1],
    serverSlot: 1,
    rotation: [1, 0],
  },
};
export const SERVE_POSITION = { x: 2.6, depth: 11.2 } as const;

/** Colyseus room type name registered by the server. */
export const ROOM_NAME = 'volley';
