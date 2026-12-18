import type { TeamSize } from '../constants/match.js';

export const MatchPhase = {
  Waiting: 0,
  PreServe: 1,
  Rally: 2,
  PointScored: 3,
  MatchOver: 4,
} as const;
export type MatchPhase = (typeof MatchPhase)[keyof typeof MatchPhase];

export const PointReason = {
  None: 0,
  BallIn: 1,
  BallOut: 2,
  AntennaOut: 3,
  FourTouches: 4,
  DoubleTouch: 5,
  ServeFault: 6,
} as const;
export type PointReason = (typeof PointReason)[keyof typeof PointReason];

export const RoomMode = {
  /** You + bots vs a bots team, single human, pausable. */
  Training: 'training',
  /** Friends join by code before the host starts; bots fill the empty slots. */
  Private: 'private',
  /** Bots-only match watched by everyone in the lobby (menu background). */
  Showcase: 'showcase',
  /** Quick match: players found by the matchmaker, bots fill the empty slots. Joined only by them. */
  Public: 'public',
  /** Interactive tutorial: one human on the court, one drill per step, each move checked. Pausable. */
  Tutorial: 'tutorial',
} as const;
export type RoomMode = (typeof RoomMode)[keyof typeof RoomMode];

/** The player's name comes from the verified session token, never from join options. */
export interface JoinOptions {
  mode: RoomMode;
  /** Players per team (2, 3 or 4) for training and private rooms; 4 when omitted. */
  teamSize?: TeamSize;
}

/** Private room access codes: short, readable, no ambiguous characters (0/O, 1/I). */
export const ROOM_CODE_LENGTH = 6;
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const ClientMessage = {
  Input: 'input',
  TrainingPause: 'training:pause',
  TrainingResetPoint: 'training:resetPoint',
  TrainingRestart: 'training:restart',
  /** Tutorial: skip the current step (counts as done). */
  TutorialSkip: 'tutorial:skip',
  /** Private room, before the start: move to the other team (if it has a free slot). */
  RoomSwitchTeam: 'room:switchTeam',
  /** Private room, host only: start the match (or play again once it is over). */
  RoomStart: 'room:start',
  /** Private room, host only, before the start: switch between 2v2, 3v3 and 4v4. */
  RoomSetTeamSize: 'room:setTeamSize',
} as const;

export const ServerMessage = {
  SelfState: 'self',
  /** A player touched the ball: drives hit effects (and later audio) on clients. */
  Touch: 'touch',
  /** RankResult for this player once a ranked (quick) match ends. */
  RankResult: 'rank:result',
} as const;
