import { describe, expect, it } from 'vitest';

import { FIXED_DT, PLAYER_GRAVITY } from '../constants/physics.js';
import { DIVE_COST, JUMP_VELOCITY } from '../constants/player.js';
import { NET_PLAYER_GAP } from '../constants/court.js';
import { BallEvent, BallMode } from '../types/ball.js';
import { HitKind } from '../types/hit.js';
import { Buttons, type PlayerInput } from '../types/input.js';
import { PlayerAction } from '../types/player.js';
import { decodeInput, decodeSelfState, encodeSelfState } from '../protocol/wire.js';
import { createBall, stepBall } from './ball.js';
import { applyHit } from './hits.js';
import { createPlayerSim, stepPlayer } from './player.js';
import { createTrajectory, predictTrajectory } from './trajectory.js';

function input(partial: Partial<PlayerInput> = {}): PlayerInput {
  return { seq: 0, mx: 0, mz: 0, ax: 0, az: 5, buttons: 0, ...partial };
}

describe('ball hits', () => {
  it('bump lands exactly on the aim point', () => {
    const ball = createBall();
    Object.assign(ball, { x: 1, y: 1, z: -6, mode: BallMode.Flight });
    const player = createPlayerSim(-1);
    Object.assign(player, { x: 1, z: -6.5, aimX: -2, aimZ: -2 });
    applyHit(ball, player, HitKind.Bump, false, 0);
    const trajectory = predictTrajectory(ball, createTrajectory());
    expect(trajectory.landed).toBe(true);
    expect(trajectory.landX).toBeCloseTo(-2, 1);
    expect(trajectory.landZ).toBeCloseTo(-2, 1);
  });

  it('a bump aimed just over the net clears it, landing as close to the aim as possible', () => {
    const ball = createBall();
    Object.assign(ball, { x: 0, y: 1, z: -8, mode: BallMode.Flight });
    const player = createPlayerSim(-1);
    Object.assign(player, { x: 0, z: -8.5, aimX: 0, aimZ: 0.6 });
    applyHit(ball, player, HitKind.Bump, false, 0);
    const trajectory = predictTrajectory(ball, createTrajectory());
    expect(trajectory.landZ).toBeGreaterThan(0.6);
    expect(trajectory.landZ).toBeLessThan(7);
  });

  it('a ball driven into the net bounces back to its own side', () => {
    const ball = createBall();
    Object.assign(ball, { x: 0, y: 1.5, z: -1, vx: 0, vy: 0, vz: 12, mode: BallMode.Flight });
    let events = 0;
    for (let i = 0; i < 30; i++) events |= stepBall(ball, FIXED_DT);
    expect(events & BallEvent.NetHit).toBeTruthy();
    expect(events & BallEvent.CrossedNet).toBeFalsy();
    expect(ball.z).toBeLessThan(0);
  });
});

describe('player movement', () => {
  it('a tap jump reaches the expected apex and holding jumps higher', () => {
    const apex = (held: boolean): number => {
      const p = createPlayerSim(-1);
      let max = 0;
      stepPlayer(p, input({ buttons: Buttons.JumpPressed | (held ? Buttons.JumpHeld : 0) }), FIXED_DT);
      for (let i = 0; i < 90; i++) {
        stepPlayer(p, input({ buttons: held ? Buttons.JumpHeld : 0 }), FIXED_DT);
        max = Math.max(max, p.y);
      }
      return max;
    };
    const tap = apex(false);
    const analyticApex = (JUMP_VELOCITY * JUMP_VELOCITY) / (2 * PLAYER_GRAVITY);
    expect(Math.abs(tap - analyticApex)).toBeLessThan(analyticApex * 0.1);
    expect(apex(true)).toBeGreaterThan(tap + 0.3);
  });

  it('players can never cross the net', () => {
    const p = createPlayerSim(-1);
    p.z = -1;
    for (let i = 0; i < 120; i++) stepPlayer(p, input({ mz: 1 }), FIXED_DT);
    expect(p.z).toBeCloseTo(-NET_PLAYER_GAP, 5);
  });

  it('sprinting until empty exhausts the player, who then cannot dive', () => {
    const p = createPlayerSim(-1);
    p.z = -14;
    for (let i = 0; i < 60 * 8 && !p.exhausted; i++) {
      stepPlayer(p, input({ mx: i % 240 < 120 ? 1 : -1, buttons: Buttons.Sprint }), FIXED_DT);
    }
    expect(p.exhausted).toBe(true);
    p.stamina = DIVE_COST + 1; // still below the exhaustion recovery threshold
    stepPlayer(p, input({ mx: 1, buttons: Buttons.SecondaryPressed }), FIXED_DT);
    expect(p.action).not.toBe(PlayerAction.Dive);
  });
});

describe('wire protocol', () => {
  it('round-trips the full self state', () => {
    const p = createPlayerSim(1);
    Object.assign(p, {
      x: 1.25,
      vy: -3,
      stamina: 42.5,
      exhausted: true,
      action: PlayerAction.Spike,
      airActionUsed: true,
    });
    const copy = createPlayerSim(-1);
    expect(decodeSelfState(encodeSelfState(77, p), copy)).toBe(77);
    expect(copy).toEqual(p);
  });

  it('rejects malformed inputs and clamps hostile values', () => {
    const out = input();
    expect(decodeInput('nope', out)).toBe(false);
    expect(decodeInput([1, 2, 3], out)).toBe(false);
    expect(decodeInput([-1, 0, 0, 0, 0, 0], out)).toBe(false);
    expect(decodeInput([5, 99, Number.NaN, 1e9, -1e9, 255], out)).toBe(true);
    expect(out).toEqual({ seq: 5, mx: 1, mz: 0, ax: 40, az: -40, buttons: 31 });
  });
});
