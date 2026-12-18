import { afterEach, describe, expect, it, vi } from 'vitest';

import { hasSeenTutorial, markTutorialSeen } from './tutorial';

function stubStorage(): Map<string, string> {
  const values = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  });
  return values;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('tutorial storage', () => {
  it('is unseen on the first visit and seen once marked', () => {
    const values = stubStorage();
    expect(hasSeenTutorial()).toBe(false);
    markTutorialSeen();
    expect(hasSeenTutorial()).toBe(true);
    expect(values.get('volleyio@tutorialSeen')).toBe('true');
  });

  it('counts as seen when storage is blocked, so it never reopens on every visit', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    });
    expect(hasSeenTutorial()).toBe(true);
    expect(() => markTutorialSeen()).not.toThrow();
  });
});
