/**
 * Read-only shape of the replicated room state (@colyseus/schema on the server).
 * The client types `room.state` with these contracts without depending on Colyseus.
 */
export interface PlayerView {
  readonly id: string;
  readonly name: string;
  readonly team: number;
  readonly isBot: boolean;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly action: number;
  readonly stamina: number;
}

export interface BallView {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly vx: number;
  readonly vy: number;
  readonly vz: number;
  readonly mode: number;
  readonly pace: number;
  readonly force: number;
}

export interface PlayerCollectionView {
  readonly size: number;
  get(id: string): PlayerView | undefined;
  forEach(callback: (player: PlayerView, id: string) => void): void;
}

export interface MatchStateView {
  readonly mode: string;
  /** Private rooms: access code, host session id, and whether the host started the match. */
  readonly code: string;
  readonly hostId: string;
  readonly started: boolean;
  /** Players per team: 2, 3 or 4. */
  readonly teamSize: number;
  /** Quick match worth PDL. False when a guest plays it (friendly) and in every other mode. */
  readonly ranked: boolean;
  readonly phase: number;
  readonly tick: number;
  readonly paused: boolean;
  readonly scoreA: number;
  readonly scoreB: number;
  readonly servingTeam: number;
  readonly serverId: string;
  readonly touchTeam: number;
  readonly touchCount: number;
  /** Serve tossed but not hit yet (only the server may touch the ball). */
  readonly serveInProgress: boolean;
  /** The ball came straight from the serve: the other team may only receive it, not block or spike it. */
  readonly ballFromServe: boolean;
  readonly lastToucherId: string;
  /**
   * Early spike warning: team of a player about to spike (-1 when none) and where that spike
   * would land right now. Gives defenders a few hundred milliseconds to react.
   */
  readonly telegraphTeam: number;
  readonly telegraphX: number;
  readonly telegraphZ: number;
  readonly lastPointTeam: number;
  readonly pointReason: number;
  readonly winnerTeam: number;
  /**
   * Tutorial: current step (TutorialStep; TUTORIAL_STEP_COUNT once over), whether it was just done
   * (the next one starts shortly), and why the last try missed (TutorialMiss). Zero in other modes.
   */
  readonly tutorialStep: number;
  readonly tutorialStepDone: boolean;
  readonly tutorialMiss: number;
  readonly ball: BallView;
  readonly players: PlayerCollectionView;
}
