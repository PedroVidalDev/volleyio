import { COURT_HALF_LENGTH, COURT_HALF_WIDTH } from '../constants/court.js';
import { SERVE_POSITION, type TeamLayout } from '../constants/match.js';
import { BALL_RADIUS } from '../constants/physics.js';
import { Team, type CourtSide } from '../types/team.js';

export interface Point2 {
  x: number;
  z: number;
}

export function teamSide(team: Team): CourtSide {
  return team === Team.A ? -1 : 1;
}

export function sideOfZ(z: number): CourtSide {
  return z < 0 ? -1 : 1;
}

export function teamOfSide(side: CourtSide): Team {
  return side < 0 ? Team.A : Team.B;
}

export function otherTeam(team: Team): Team {
  return team === Team.A ? Team.B : Team.A;
}

/** Lines are "in": the ball counts as inside when it touches any line. */
export function isInsideCourt(x: number, z: number): boolean {
  return Math.abs(x) <= COURT_HALF_WIDTH + BALL_RADIUS && Math.abs(z) <= COURT_HALF_LENGTH + BALL_RADIUS;
}

/** Formation slots are expressed from the team's own view facing the net; mirror them into world space. */
export function formationPosition(layout: TeamLayout, side: CourtSide, slot: number, out: Point2): Point2 {
  const spot = layout.formation[slot] ?? layout.formation[0];
  out.x = spot.x * side;
  out.z = spot.depth * side;
  return out;
}

export function servePosition(side: CourtSide, out: Point2): Point2 {
  out.x = SERVE_POSITION.x * side;
  out.z = SERVE_POSITION.depth * side;
  return out;
}

/** Yaw (radians) that faces the net from the given side. Yaw 0 faces +z. */
export function yawTowardNet(side: CourtSide): number {
  return side < 0 ? 0 : Math.PI;
}
