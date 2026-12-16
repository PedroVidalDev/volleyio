/**
 * Router state of a match opened by a click on "Jogar": that click still lets the match page
 * capture the mouse, so the match starts without a second "Jogar" menu.
 */
export const AUTO_START_STATE = { autoStart: true } as const;

export function isAutoStart(state: unknown): boolean {
  return typeof state === 'object' && state !== null && 'autoStart' in state && state.autoStart === true;
}
