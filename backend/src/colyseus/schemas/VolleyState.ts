import { schema, t, type SchemaType } from '@colyseus/schema';

/** Lean, flat per-player fields used for rendering. Full sim state goes only to its owner. */
export const PlayerState = schema(
  {
    id: t.string(),
    name: t.string(),
    team: t.uint8(),
    isBot: t.boolean(),
    x: t.float32(),
    y: t.float32(),
    z: t.float32(),
    yaw: t.float32(),
    action: t.uint8(),
    stamina: t.uint8(),
  },
  'PlayerState',
);
export type PlayerState = SchemaType<typeof PlayerState>;

export const BallState = schema(
  {
    x: t.float32(),
    y: t.float32(),
    z: t.float32(),
    vx: t.float32(),
    vy: t.float32(),
    vz: t.float32(),
    mode: t.uint8(),
    pace: t.float32(),
    force: t.float32(),
  },
  'BallState',
);
export type BallState = SchemaType<typeof BallState>;

export const VolleyState = schema(
  {
    mode: t.string(),
    code: t.string(),
    hostId: t.string(),
    started: t.boolean(),
    teamSize: t.uint8(),
    ranked: t.boolean(),
    phase: t.uint8(),
    tick: t.uint32(),
    paused: t.boolean(),
    scoreA: t.uint8(),
    scoreB: t.uint8(),
    servingTeam: t.uint8(),
    serverId: t.string(),
    touchTeam: t.int8(),
    touchCount: t.uint8(),
    serveInProgress: t.boolean(),
    ballFromServe: t.boolean(),
    lastToucherId: t.string(),
    telegraphTeam: t.int8(),
    telegraphX: t.float32(),
    telegraphZ: t.float32(),
    lastPointTeam: t.int8(),
    pointReason: t.uint8(),
    winnerTeam: t.int8(),
    tutorialStep: t.uint8(),
    tutorialStepDone: t.boolean(),
    tutorialMiss: t.uint8(),
    ball: BallState,
    players: t.map(PlayerState),
  },
  'VolleyState',
);
export type VolleyState = SchemaType<typeof VolleyState>;
