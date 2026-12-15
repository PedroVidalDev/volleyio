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
  Training: 'training',
} as const;
export type RoomMode = (typeof RoomMode)[keyof typeof RoomMode];

export interface JoinOptions {
  mode: RoomMode;
  name?: string;
}

export const ClientMessage = {
  Input: 'input',
  TrainingPause: 'training:pause',
  TrainingResetPoint: 'training:resetPoint',
  TrainingRestart: 'training:restart',
} as const;

export const ServerMessage = {
  SelfState: 'self',
  /** A player touched the ball: drives hit effects (and later audio) on clients. */
  Touch: 'touch',
} as const;
