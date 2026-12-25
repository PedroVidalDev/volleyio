import { describe, expect, it } from 'vitest';

import { BALL_RADIUS, FIXED_DT, PLAYER_GRAVITY, RALLY_PACE_MAX } from '../constants/physics.js';
import {
  BUMP_ZONE,
  DIVE_COST,
  JUMP_CHARGE_TIME,
  JUMP_VELOCITY_MAX,
  JUMP_VELOCITY_MIN,
  SET_CHARGE_TIME,
  SET_FAST_PASS_HEIGHT,
  SPIKE_CHARGE_TIME,
  SPIKE_ZONE,
} from '../constants/player.js';
import { COURT_HALF_LENGTH, NET_HEIGHT, NET_PLAYER_GAP } from '../constants/court.js';
import { BallEvent, BallMode } from '../types/ball.js';
import { HitKind } from '../types/hit.js';
import { Buttons, type PlayerInput } from '../types/input.js';
import { ChargeKind, PlayerAction, type PlayerSim } from '../types/player.js';
import { decodeInput, decodeSelfState, encodeSelfState } from '../protocol/wire.js';
import { createBall, stepBall } from './ball.js';
import { activeHitKind, applyHit, driveHeightAtNet, hitZoneOverlap, spikeSpeed } from './hits.js';
import { chargePower, createPlayerSim, stepPlayer } from './player.js';
import { createTrajectory, predictTrajectory } from './trajectory.js';

function input(partial: Partial<PlayerInput> = {}): PlayerInput {
  return { seq: 0, mx: 0, mz: 0, ax: 0, az: 5, buttons: 0, ...partial };
}

/** Holds `button` for `ticks` ticks, then lets go (the release tick fires the action). */
function holdAndRelease(p: PlayerSim, button: number, ticks: number): void {
  for (let i = 0; i < ticks; i++) stepPlayer(p, input({ buttons: button }), FIXED_DT);
  stepPlayer(p, input(), FIXED_DT);
}

function apexOfJump(chargeTicks: number): number {
  const p = createPlayerSim(-1);
  holdAndRelease(p, Buttons.JumpHeld, chargeTicks);
  let max = p.y;
  for (let i = 0; i < 90; i++) {
    stepPlayer(p, input(), FIXED_DT);
    max = Math.max(max, p.y);
  }
  return max;
}

function horizontalSpeed(ball: { vx: number; vz: number }): number {
  return Math.hypot(ball.vx, ball.vz);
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

  it('a fuller spike drives the ball faster to the same spot', () => {
    const speed = (power: number): number => {
      const ball = createBall();
      Object.assign(ball, { x: 0, y: 3.4, z: -1, mode: BallMode.Flight });
      const player = createPlayerSim(-1);
      Object.assign(player, { x: 0, y: 1.2, z: -1.3, aimX: 1, aimZ: 7, power });
      applyHit(ball, player, HitKind.Spike, false, 0);
      return horizontalSpeed(ball);
    };
    expect(speed(1)).toBeGreaterThan(speed(0) * 1.5);
  });

  it('a full jump serve aimed short clears the net by landing deeper', () => {
    const ball = createBall();
    Object.assign(ball, { x: 0, y: 3.6, z: -10.4, mode: BallMode.Flight });
    const player = createPlayerSim(-1);
    Object.assign(player, { x: 0, y: 1.3, z: -10.7, aimX: 0, aimZ: 3, power: 1 });
    expect(driveHeightAtNet(0, 3.6, -10.4, 0, 3, spikeSpeed(1, true))).toBeLessThan(NET_HEIGHT);
    applyHit(ball, player, HitKind.Spike, true, 0);
    let events = 0;
    while (ball.mode === BallMode.Flight && (events & (BallEvent.NetHit | BallEvent.Ground)) === 0) {
      events = stepBall(ball, FIXED_DT);
    }
    expect(events & BallEvent.NetHit).toBe(0);
    expect(ball.z).toBeGreaterThan(3);
    expect(ball.z).toBeLessThan(10);
  });

  describe('serve timing', () => {
    /** A float serve toward (0, 7), met `above` (share of the reach) over the bump zone center and `side` across. */
    const floatServe = (above: number, side = 0) => {
      const player = createPlayerSim(-1);
      Object.assign(player, { x: 0, y: 0, z: -11.5, yaw: 0, aimX: 0, aimZ: 7 });
      const reach = BUMP_ZONE.radius + BALL_RADIUS;
      const ball = createBall();
      Object.assign(ball, {
        x: side * reach,
        y: BUMP_ZONE.up + above * reach,
        z: player.z + BUMP_ZONE.forward,
        mode: BallMode.Flight,
      });
      applyHit(ball, player, HitKind.Bump, true, 0);
      return predictTrajectory(ball, createTrajectory());
    };

    it('a float serve met near the zone center lands on the aim', () => {
      const landing = floatServe(0.2);
      expect(landing.landed).toBe(true);
      expect(landing.landX).toBeCloseTo(0, 0);
      expect(landing.landZ).toBeCloseTo(7, 0);
    });

    it('met high in the zone (early) it flies long, low (late) short, off to a side it drifts', () => {
      expect(floatServe(0.9).landZ).toBeGreaterThan(COURT_HALF_LENGTH);
      const late = floatServe(-0.6).landZ;
      expect(late).toBeLessThan(5);
      expect(late).toBeGreaterThan(0);
      expect(floatServe(0, 0.8).landX).toBeGreaterThan(1.5);
    });

    it('a jump serve met low in the zone does not clear the net', () => {
      // The full jump serve above clears the net when met at the zone center; met low, it does not.
      const player = createPlayerSim(-1);
      Object.assign(player, { x: 0, y: 1.3, z: -10.7, aimX: 0, aimZ: 3, power: 1 });
      const ball = createBall();
      const low = player.y + SPIKE_ZONE.up - 0.7 * (SPIKE_ZONE.radius + BALL_RADIUS);
      Object.assign(ball, { x: 0, y: low, z: -10.4, mode: BallMode.Flight });
      applyHit(ball, player, HitKind.Spike, true, 0);
      let events = 0;
      while (ball.mode === BallMode.Flight && (events & (BallEvent.NetHit | BallEvent.Ground)) === 0) {
        events = stepBall(ball, FIXED_DT);
      }
      // Into the net, or down on the server's own side.
      expect((events & BallEvent.NetHit) === 0 && ball.z > 0).toBe(false);
    });
  });

  describe('set', () => {
    // Set from x = 1 toward an attacker at x = -2.5, along the net.
    const AIM_X = -2.5;
    const setFlight = (power: number) => {
      const ball = createBall();
      Object.assign(ball, { x: 1, y: 2, z: -2, mode: BallMode.Flight });
      const player = createPlayerSim(-1);
      Object.assign(player, { x: 1, z: -2.3, aimX: AIM_X, aimZ: -0.9, power });
      applyHit(ball, player, HitKind.Set, false, 0);
      const trajectory = predictTrajectory(ball, createTrajectory());
      const peak = Math.max(...trajectory.ys.subarray(0, trajectory.count));
      // First sample over the aim point: when the attacker can meet the ball there.
      let atAim = 0;
      while (atAim < trajectory.count - 1 && trajectory.xs[atAim] > AIM_X) atAim++;
      return { trajectory, peak, atAim, heightAtAim: trajectory.ys[atAim] };
    };

    it('a tap is the usual high parabola that comes down on the aim point', () => {
      const tap = setFlight(0);
      expect(tap.peak).toBeGreaterThan(7.5);
      expect(tap.trajectory.landX).toBeCloseTo(AIM_X, 1);
      expect(tap.trajectory.landZ).toBeCloseTo(-0.9, 1);
    });

    it('a full charge flies low and fast, crossing the aim point at spike height', () => {
      const tap = setFlight(0);
      const full = setFlight(1);
      expect(full.peak).toBeLessThan(3.6);
      expect(Math.abs(full.heightAtAim - SET_FAST_PASS_HEIGHT)).toBeLessThan(0.2);
      // Reaches the attacker in well under half the time of the high set.
      expect(full.atAim).toBeLessThan(tap.atAim * 0.45);
    });
  });

  it('a faster rally follows the same path, only sooner', () => {
    const flight = (pace: number) => {
      const ball = createBall();
      Object.assign(ball, { x: 0, y: 1, z: -6, vx: 1, vy: 6, vz: 3, mode: BallMode.Flight, pace });
      return predictTrajectory(ball, createTrajectory());
    };
    const normal = flight(1);
    const fast = flight(1.5);
    expect(fast.landX).toBeCloseTo(normal.landX, 1);
    expect(fast.landZ).toBeCloseTo(normal.landZ, 1);
    expect(fast.count / normal.count).toBeCloseTo(1 / 1.5, 1);
  });

  it('every touch after the serve speeds the rally up a little, up to a cap', () => {
    const ball = createBall();
    Object.assign(ball, { x: 0, y: 1, z: -6, mode: BallMode.Flight });
    const player = createPlayerSim(-1);
    Object.assign(player, { x: 0, z: -6.4, aimX: 0, aimZ: 5 });
    applyHit(ball, player, HitKind.Bump, true, 0);
    expect(ball.pace).toBe(1);
    applyHit(ball, player, HitKind.Bump, false, 0);
    expect(ball.pace).toBeGreaterThan(1);
    // A stretched rally stays playable: ten touches in, the ball is at most a tenth faster.
    for (let i = 1; i < 10; i++) applyHit(ball, player, HitKind.Bump, false, 0);
    expect(ball.pace).toBeLessThanOrEqual(1.1 + 1e-9);
    for (let i = 0; i < 100; i++) applyHit(ball, player, HitKind.Bump, false, 0);
    expect(ball.pace).toBe(RALLY_PACE_MAX);
    expect(ball.pace).toBeLessThanOrEqual(1.2);
  });

  /** A spike meeting a blocker at (0, blockerY, 0.4); returns the ball right after the block. */
  function blockSpike(ballX: number, ballY: number, blockerY: number, force: number, vz = 15) {
    const ball = createBall();
    Object.assign(ball, { x: ballX, y: ballY, z: -0.3, vx: 0, vy: -5, vz, mode: BallMode.Flight, force });
    const blocker = createPlayerSim(1);
    Object.assign(blocker, { x: 0, y: blockerY, z: 0.4 });
    const overlap = hitZoneOverlap(blocker, HitKind.Block, ball.x, ball.y, ball.z);
    expect(overlap).toBeGreaterThanOrEqual(0);
    applyHit(ball, blocker, HitKind.Block, false, overlap);
    return ball;
  }

  it('a well placed, well timed block stuffs even a full spike', () => {
    // The ball meets the middle of the hands right at the front edge of the zone (where a tick catches it).
    const ball = blockSpike(0, 3.1, 0.8, 1);
    expect(ball.vz).toBeLessThan(0);
    expect(ball.vy).toBeLessThan(0);
  });

  it('a strong spike beats the edge of the hands; a weaker one is popped up', () => {
    const beaten = blockSpike(0.65, 3.1, 0.8, 0.9);
    expect(beaten.vz).toBeGreaterThan(5);
    const deflected = blockSpike(0.65, 3.1, 0.8, 0.4);
    expect(deflected.vz).toBeGreaterThan(0);
    expect(deflected.vy).toBeGreaterThan(0);
    expect(deflected.force).toBe(0);
  });

  it('a block that went up too high still pops the ball up off the body', () => {
    // Hands from about 3.2 m up: the ball passes under them, at the blocker's chest.
    const ball = blockSpike(0.1, 2.7, 1.4, 1);
    expect(ball.vz).toBeGreaterThan(0);
    expect(ball.vy).toBeGreaterThan(0);
    expect(ball.force).toBe(0);
  });

  it('a harder spike deflects deeper off the block', () => {
    const landing = (vz: number): number => {
      const ball = blockSpike(0.65, 3.1, 0.8, 0.4, vz);
      return predictTrajectory(ball, createTrajectory()).landZ;
    };
    expect(landing(20)).toBeGreaterThan(landing(10) + 1);
  });

  it('a tired player passes a hard ball off line; a rested one passes it clean', () => {
    const missedBy = (stamina: number, force: number): number => {
      const ball = createBall();
      Object.assign(ball, { x: 0.3, y: 1, z: -6, vx: 0, vy: -4, vz: -15, mode: BallMode.Flight, force });
      const player = createPlayerSim(-1);
      Object.assign(player, { x: 0, z: -6.4, yaw: 0, aimX: 1, aimZ: -2, stamina });
      applyHit(ball, player, HitKind.Bump, false, 0);
      const trajectory = predictTrajectory(ball, createTrajectory());
      return Math.hypot(trajectory.landX - 1, trajectory.landZ + 2);
    };
    expect(missedBy(100, 1)).toBeLessThan(0.2);
    expect(missedBy(10, 0)).toBeLessThan(0.2);
    expect(missedBy(10, 1)).toBeGreaterThan(2);
    expect(missedBy(10, 1)).toBeGreaterThan(missedBy(40, 1));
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
  it('the jump takes off on release, as high as the time Space was held', () => {
    const p = createPlayerSim(-1);
    for (let i = 0; i < 10; i++) stepPlayer(p, input({ buttons: Buttons.JumpHeld }), FIXED_DT);
    expect(p.grounded).toBe(true);
    expect(p.charge).toBe(ChargeKind.Jump);

    const apex = (velocity: number): number => (velocity * velocity) / (2 * PLAYER_GRAVITY);
    const tap = apexOfJump(1);
    const full = apexOfJump(Math.ceil(JUMP_CHARGE_TIME / FIXED_DT) + 10);
    expect(Math.abs(tap - apex(JUMP_VELOCITY_MIN))).toBeLessThan(0.1);
    expect(Math.abs(full - apex(JUMP_VELOCITY_MAX))).toBeLessThan(0.1);
    expect(apexOfJump(Math.round(JUMP_CHARGE_TIME / 2 / FIXED_DT))).toBeGreaterThan(tap + 0.3);
  });

  it('a stronger jump costs more stamina, and an exhausted player only gets a weak charge', () => {
    const cost = (chargeTicks: number): number => {
      const p = createPlayerSim(-1);
      holdAndRelease(p, Buttons.JumpHeld, chargeTicks);
      return 100 - p.stamina;
    };
    expect(cost(40)).toBeGreaterThan(cost(1) * 2);

    const tired = createPlayerSim(-1);
    tired.exhausted = true;
    tired.stamina = 5;
    for (let i = 0; i < 40; i++) stepPlayer(tired, input({ buttons: Buttons.JumpHeld }), FIXED_DT);
    expect(chargePower(tired)).toBeLessThanOrEqual(0.25);
  });

  it('stamina is a budget: sprinting into a full attack drains most of it, and it comes back slowly', () => {
    const p = createPlayerSim(-1);
    for (let i = 0; i < 120; i++) stepPlayer(p, input({ mx: i % 60 < 30 ? 1 : -1, buttons: Buttons.Sprint }), FIXED_DT);
    holdAndRelease(p, Buttons.JumpHeld, Math.ceil(JUMP_CHARGE_TIME / FIXED_DT));
    holdAndRelease(p, Buttons.PrimaryHeld, Math.ceil(SPIKE_CHARGE_TIME / FIXED_DT));
    expect(p.action).toBe(PlayerAction.Spike);
    // Two seconds of sprint, a full jump and a full spike: most of the bar is gone.
    expect(p.stamina).toBeLessThan(25);

    const resting = createPlayerSim(-1);
    resting.stamina = 10;
    const rest = (seconds: number): void => {
      for (let i = 0; i < seconds / FIXED_DT; i++) stepPlayer(resting, input(), FIXED_DT);
    };
    rest(6);
    expect(resting.stamina).toBeLessThan(90);
    rest(4);
    expect(resting.stamina).toBe(100);
  });

  it('the spike charges in the air while the click is held and swings on release', () => {
    const p = createPlayerSim(-1);
    holdAndRelease(p, Buttons.JumpHeld, 20);
    for (let i = 0; i < 12; i++) stepPlayer(p, input({ buttons: Buttons.PrimaryHeld }), FIXED_DT);
    expect(p.charge).toBe(ChargeKind.Spike);
    expect(p.action).toBe(PlayerAction.None);
    stepPlayer(p, input(), FIXED_DT);
    expect(p.action).toBe(PlayerAction.Spike);
    expect(p.power).toBeGreaterThan(0.4);
    expect(activeHitKind(p)).toBe(HitKind.Spike);
  });

  it('holding E charges a set on the ground, released as a set touch', () => {
    const p = createPlayerSim(-1);
    holdAndRelease(p, Buttons.SetHeld, Math.round(SET_CHARGE_TIME / FIXED_DT));
    expect(p.grounded).toBe(true);
    expect(p.action).toBe(PlayerAction.Set);
    expect(p.power).toBeCloseTo(1, 1);
    expect(activeHitKind(p)).toBe(HitKind.Set);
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
      charge: ChargeKind.Spike,
      chargeTime: 0.2,
      power: 0.75,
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
    expect(out).toEqual({ seq: 5, mx: 1, mz: 0, ax: 40, az: -40, buttons: 63 });
  });
});
