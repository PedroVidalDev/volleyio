import { HitKind, PointReason, Team } from '@volleyio/shared';
import { describe, expect, it } from 'vitest';

import { MatchStats } from './MatchStats.js';
import type { EnginePlayer } from './types.js';

const player = (id: string, team: Team) => ({ id, team }) as EnginePlayer;
const A1 = player('a1', Team.A);
const A2 = player('a2', Team.A);
const A3 = player('a3', Team.A);
const B1 = player('b1', Team.B);
const B2 = player('b2', Team.B);
const B3 = player('b3', Team.B);
const ON_COURT = [A1, A2, A3, B1, B2, B3];

/** Plays one rally: the serve, then each contact, then the point. */
function rally(stats: MatchStats, touches: Array<[EnginePlayer, HitKind]>, winner: Team, reason = PointReason.BallIn) {
  stats.onTouch(A1, HitKind.Bump, true);
  for (const [who, kind] of touches) stats.onTouch(who, kind, false);
  stats.onPoint(winner, reason, ON_COURT);
}

describe('MatchStats', () => {
  it('credits an ace, also when the receiver shanks it', () => {
    const stats = new MatchStats();
    rally(stats, [], Team.A);
    rally(stats, [[B1, HitKind.Bump]], Team.A, PointReason.BallOut);
    expect(stats.of('a1')).toMatchObject({ aces: 2, errors: 0, pointsPlayed: 2 });
    expect(stats.of('b1')).toMatchObject({ receptions: 0, errors: 0, pointsPlayed: 2 });
  });

  it('credits reception, assist and kill on a side-out', () => {
    const stats = new MatchStats();
    rally(
      stats,
      [
        [B1, HitKind.Bump],
        [B2, HitKind.Bump],
        [B3, HitKind.Spike],
      ],
      Team.B,
    );
    expect(stats.of('b1').receptions).toBe(1);
    expect(stats.of('b2').assists).toBe(1);
    expect(stats.of('b3').kills).toBe(1);
    expect(stats.of('a1').aces).toBe(0);
  });

  it('blames the attacker who hits out, not the server', () => {
    const stats = new MatchStats();
    rally(
      stats,
      [
        [B1, HitKind.Bump],
        [B2, HitKind.Bump],
        [B3, HitKind.Spike],
      ],
      Team.A,
      PointReason.BallOut,
    );
    expect(stats.of('b3')).toMatchObject({ errors: 1, kills: 0 });
    expect(stats.of('b1').receptions).toBe(1);
    expect(stats.of('a1').aces).toBe(0);
  });

  it('credits a block point and spares the blocked attacker', () => {
    const stats = new MatchStats();
    rally(
      stats,
      [
        [B1, HitKind.Bump],
        [B2, HitKind.Bump],
        [B3, HitKind.Spike],
        [A2, HitKind.Block],
      ],
      Team.A,
    );
    expect(stats.of('a2').blocks).toBe(1);
    expect(stats.of('b3').errors).toBe(0);
  });

  it('credits the kill when the dig behind a block touch fails', () => {
    const stats = new MatchStats();
    rally(
      stats,
      [
        [B1, HitKind.Bump],
        [B2, HitKind.Bump],
        [B3, HitKind.Spike],
        [A2, HitKind.Block],
        [A3, HitKind.Dig],
      ],
      Team.B,
      PointReason.BallOut,
    );
    expect(stats.of('b3').kills).toBe(1);
    expect(stats.of('a3')).toMatchObject({ errors: 0, digs: 0 });
  });

  it('counts a block touch and the dig behind it when the rally goes on', () => {
    const stats = new MatchStats();
    rally(
      stats,
      [
        [B1, HitKind.Bump],
        [B2, HitKind.Bump],
        [B3, HitKind.Spike],
        [A2, HitKind.Block],
        [A3, HitKind.Dig],
        [A1, HitKind.Bump],
        [A2, HitKind.Spike],
      ],
      Team.A,
    );
    expect(stats.of('a2')).toMatchObject({ blockTouches: 1, kills: 1 });
    expect(stats.of('a3').digs).toBe(1);
    expect(stats.of('a1').assists).toBe(1);
  });

  it('blames the culprit of a double touch or serve fault', () => {
    const stats = new MatchStats();
    stats.onTouch(A1, HitKind.Bump, true);
    stats.onTouch(B1, HitKind.Bump, false);
    stats.onPoint(Team.A, PointReason.DoubleTouch, ON_COURT, B1);
    stats.onPoint(Team.B, PointReason.ServeFault, ON_COURT, A1);
    expect(stats.of('b1').errors).toBe(1);
    expect(stats.of('a1')).toMatchObject({ errors: 1, aces: 0 });
  });

  it('starts from zero after a reset', () => {
    const stats = new MatchStats();
    rally(stats, [], Team.A);
    stats.reset();
    expect(stats.of('a1')).toMatchObject({ aces: 0, pointsPlayed: 0 });
  });
});
