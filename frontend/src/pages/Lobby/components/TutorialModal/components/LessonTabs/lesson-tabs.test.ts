import { describe, expect, it } from 'vitest';

import { tabAfterKey } from './helpers';

describe('tabAfterKey', () => {
  it('moves one tab with the arrows and wraps around at both ends', () => {
    expect(tabAfterKey('ArrowRight', 0, 6)).toBe(1);
    expect(tabAfterKey('ArrowRight', 5, 6)).toBe(0);
    expect(tabAfterKey('ArrowLeft', 0, 6)).toBe(5);
    expect(tabAfterKey('ArrowLeft', 3, 6)).toBe(2);
  });

  it('ignores every other key', () => {
    expect(tabAfterKey('Enter', 2, 6)).toBeNull();
    expect(tabAfterKey('ArrowDown', 2, 6)).toBeNull();
  });
});
