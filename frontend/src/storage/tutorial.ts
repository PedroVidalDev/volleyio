const TUTORIAL_SEEN_KEY = 'volleyio@tutorialSeen';

/**
 * Whether this browser already saw the tutorial, which opens by itself only on the first lobby visit.
 * Without storage it counts as seen: the tutorial would otherwise reopen on every visit.
 */
export function hasSeenTutorial(): boolean {
  try {
    return localStorage.getItem(TUTORIAL_SEEN_KEY) === 'true';
  } catch {
    return true;
  }
}

export function markTutorialSeen(): void {
  try {
    localStorage.setItem(TUTORIAL_SEEN_KEY, 'true');
  } catch {
    // Storage unavailable: nothing to remember.
  }
}
