import { Team } from '@volleyio/shared';
import { describe, expect, it } from 'vitest';

import { MatchEngine } from '../simulation/MatchEngine.js';
import { createPlayerState } from './stateSync.js';

describe('createPlayerState', () => {
  it('fills the body fields right away, before any engine sync', () => {
    const engine = new MatchEngine();
    const player = engine.addPlayer('p1', 'Ana', Team.A, false, 0);
    player.sim.x = 1.5;
    player.sim.z = -4;
    player.sim.yaw = 0.3;
    const state = createPlayerState(player);
    expect(state.x).toBe(1.5);
    expect(state.y).toBe(0);
    expect(state.z).toBe(-4);
    expect(state.yaw).toBeCloseTo(0.3);
    expect(state.stamina).toBe(100);
  });
});
