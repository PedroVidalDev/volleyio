export const Team = {
  A: 0, // blue, defends z < 0
  B: 1, // orange, defends z > 0
} as const;
export type Team = (typeof Team)[keyof typeof Team];

/** Sentinel used when no team currently owns the touch sequence. */
export const NO_TEAM = -1;

/** -1 for Team A (negative z half), +1 for Team B (positive z half). */
export type CourtSide = -1 | 1;
