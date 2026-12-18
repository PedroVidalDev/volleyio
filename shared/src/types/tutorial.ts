/** Steps of the interactive tutorial, in the order they are played. */
export const TutorialStep = {
  Move: 0,
  Sprint: 1,
  Jump: 2,
  Serve: 3,
  Receive: 4,
  Dive: 5,
  Set: 6,
  Block: 7,
  Spike: 8,
} as const;
export type TutorialStep = (typeof TutorialStep)[keyof typeof TutorialStep];

/** Number of steps: `tutorialStep` reaches it once the tutorial is over. */
export const TUTORIAL_STEP_COUNT = 9;

/** Why the last try at the current step did not count (shown as a hint until the next try counts). */
export const TutorialMiss = {
  None: 0,
  /** The ball reached the floor before the expected touch. */
  Dropped: 1,
  /** Touched with another move than the one the step asks for. */
  WrongTouch: 2,
  /** Set aimed too far from the net (or over it). */
  SetTooFar: 3,
  /** Serve into the net, out, or a toss never hit. */
  ServeFault: 4,
  /** Jumped without charging (Space released too soon). */
  WeakJump: 5,
} as const;
export type TutorialMiss = (typeof TutorialMiss)[keyof typeof TutorialMiss];
