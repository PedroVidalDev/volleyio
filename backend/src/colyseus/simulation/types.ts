import type { HitKind, PlayerInput, PlayerSim, PointReason, Team } from '@volleyio/shared';

export interface EnginePlayer {
  readonly id: string;
  readonly name: string;
  readonly team: Team;
  /** Humans who leave mid-match are handed over to the bot AI. */
  isBot: boolean;
  /** Rotation slot (0 front-left, 1 front-right, 2 back-left, 3 back-right/server). */
  slot: number;
  readonly sim: PlayerSim;
  /** Pending human inputs, consumed one per tick. Bots write `botInput` directly. */
  readonly inputQueue: PlayerInput[];
  readonly botInput: PlayerInput;
  lastReceivedSeq: number;
  ack: number;
  starvedTicks: number;
}

/** Optional hooks for match events (stats in tests today, SFX broadcasts later). */
export interface MatchEngineListener {
  onTouch?(player: EnginePlayer, kind: HitKind): void;
  onPoint?(team: Team, reason: PointReason): void;
}
