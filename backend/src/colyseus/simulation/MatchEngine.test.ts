import {
  BallMode,
  Buttons,
  ChargeKind,
  HitKind,
  MatchPhase,
  NO_TEAM,
  PlayerAction,
  ServeState,
  TEAM_LAYOUTS,
  Team,
  PointReason,
  encodeInput,
  findDescendingSample,
  formationPosition,
  hitZoneOverlap,
  setApex,
  teamSide,
  teleportPlayer,
  type TeamSize,
} from '@volleyio/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { MatchEngine } from './MatchEngine.js';

const SERVER_SLOT = TEAM_LAYOUTS[4].serverSlot;

function fillBots(engine: MatchEngine, skip?: { team: Team; slot: number }): void {
  let id = 0;
  for (const team of [Team.A, Team.B]) {
    for (let slot = 0; slot < engine.layout.formation.length; slot++) {
      if (skip && skip.team === team && skip.slot === slot) continue;
      engine.addPlayer(`bot-${id++}`, 'Bot', team, true, slot);
    }
  }
}

/** Deterministic Math.random (mulberry32), so statistical bot checks never flake. */
function seedRandom(seed: number): void {
  let state = seed;
  vi.spyOn(Math, 'random').mockImplementation(() => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

/** Team A of `size` in drills: a human in `humanSlot` (or none), bots elsewhere, all at their spots. */
function drillTeam(size: TeamSize, humanSlot = -1): MatchEngine {
  const engine = new MatchEngine();
  engine.layout = TEAM_LAYOUTS[size];
  engine.drills = true;
  const side = teamSide(Team.A);
  const spot = { x: 0, z: 0 };
  for (let slot = 0; slot < size; slot++) {
    const human = slot === humanSlot;
    const player = engine.addPlayer(human ? 'human' : `bot-${slot}`, human ? 'Human' : 'Bot', Team.A, !human, slot);
    const home = formationPosition(engine.layout, side, slot, spot);
    teleportPlayer(player.sim, home.x, home.z, side > 0 ? Math.PI : 0);
  }
  return engine;
}

/** Team B sets high toward their net at world x = `x`, as their second touch (no B players needed). */
function opponentSetsTo(engine: MatchEngine, x: number): void {
  const sideB = teamSide(Team.B);
  // About 2 s up to an 8 m peak and down to spike height, 0.9 m from the net.
  const time = 2.08;
  engine.launchBall({ x: 0, y: 2.2, z: sideB * 2, vx: x / time, vy: 10.77, vz: (sideB * -1.1) / time }, Team.B, 2);
}

/** Whether a team A bot went up at the net within `ticks`. */
function botBlocks(engine: MatchEngine, ticks: number): boolean {
  for (let i = 0; i < ticks; i++) {
    engine.step();
    if (engine.players.some((p) => p.isBot && !p.sim.grounded && Math.abs(p.sim.z) < 1.6)) return true;
  }
  return false;
}

describe('MatchEngine', () => {
  it('plays real rallies between 8 bots', () => {
    let touches = 0;
    let points = 0;
    const engine = new MatchEngine({ onTouch: () => touches++, onPoint: () => points++ });
    fillBots(engine);
    engine.startMatch();
    for (let i = 0; i < 60 * 180; i++) engine.step();
    expect(points).toBeGreaterThan(4);
    expect(touches / points).toBeGreaterThan(2);
    expect(engine.score[0] + engine.score[1]).toBe(points);
  });

  it('a bot leaves the ball off its own block to a teammate, even when it is the closest', () => {
    seedRandom(3);
    const touchers: string[] = [];
    const engine = new MatchEngine({ onTouch: (player) => touchers.push(player.id) });
    engine.layout = TEAM_LAYOUTS[2];
    engine.drills = true;
    const blocker = engine.addPlayer('blocker', 'Bot', Team.A, true, 0);
    const teammate = engine.addPlayer('teammate', 'Bot', Team.A, true, 1);
    const side = blocker.sim.side;
    teleportPlayer(blocker.sim, 0, side * 0.45, 0);
    teleportPlayer(teammate.sim, 1.5, side * 7, 0);
    // Popped up off the block: it lands about 2.7 m from the net, much closer to the blocker.
    engine.launchBall({ x: 0, y: 3, z: side * 0.3, vx: 0, vy: 4, vz: side * 2 }, Team.A, 0);
    engine.lastToucherId = blocker.id;
    engine.lastTouchWasBlock = true;
    for (let i = 0; i < 60 * 2 && touchers.length === 0; i++) engine.step();
    expect(touchers[0]).toBe(teammate.id);
  });

  it('bots miss some serves (timing, like people), but never let the toss drop', () => {
    seedRandom(11);
    let serves = 0;
    let missed = 0;
    let dropped = 0;
    let lastTouchWasServe = false;
    let touchedThisPoint = false;
    const engine = new MatchEngine({
      onTouch: (_player, _kind, isServe) => {
        if (isServe) serves++;
        lastTouchWasServe = isServe;
        touchedThisPoint = true;
      },
      onPoint: (_team, reason) => {
        if (!touchedThisPoint) dropped++;
        else if (lastTouchWasServe && reason !== PointReason.BallIn) missed++;
        lastTouchWasServe = false;
        touchedThisPoint = false;
      },
    });
    fillBots(engine);
    engine.startMatch();
    for (let i = 0; i < 60 * 600; i++) {
      engine.step();
      if (engine.phase === MatchPhase.MatchOver) engine.startMatch();
    }
    expect(dropped).toBe(0);
    expect(serves).toBeGreaterThan(30);
    expect(missed).toBeGreaterThan(0);
    expect(missed / serves).toBeLessThan(0.25);
  });

  it('bots spike hard and set high; a quick set is rare', () => {
    seedRandom(7);
    const spikePowers: number[] = [];
    const setApexes: number[] = [];
    const engine = new MatchEngine({
      onTouch: (player, kind, isServe) => {
        if (isServe) return;
        if (kind === HitKind.Spike) spikePowers.push(player.sim.power);
        if (kind === HitKind.Set) setApexes.push(setApex(player.sim.power));
      },
    });
    fillBots(engine);
    engine.startMatch();
    for (let i = 0; i < 60 * 600; i++) engine.step();

    // Swings are picked between 45% and 95%: the charge must not be cut short in the air.
    const averagePower = spikePowers.reduce((sum, power) => sum + power, 0) / spikePowers.length;
    expect(averagePower).toBeGreaterThan(0.55);
    // High sets (about 8 m up).
    expect(setApexes.length).toBeGreaterThan(30);
    expect(setApexes.filter((apex) => apex >= 7).length / setApexes.length).toBeGreaterThan(0.85);
  });

  it('the bot covering a human reception gives them room', () => {
    // 2v2: a serve straight at the human, who bumps it once it is in reach. The partner bot covers
    // from behind, but never closer than 1.7 m (it used to wait about 1.15 m behind them).
    const engine = drillTeam(2, 0);
    const human = engine.getPlayer('human')!;
    const side = human.sim.side;
    engine.launchBall({ x: human.sim.x, y: 2.6, z: -side * 11, vx: 0, vy: 5, vz: side * 13 }, Team.B, 1);
    let seq = 1;
    let closest = Number.POSITIVE_INFINITY;
    for (let i = 0; i < 120 && engine.touchTeam !== Team.A; i++) {
      const b = engine.ball;
      const overlap = hitZoneOverlap(human.sim, HitKind.Bump, b.x, b.y, b.z);
      const buttons = b.vy < 0 && overlap >= 0 && overlap <= 0.6 ? Buttons.PrimaryPressed : 0;
      engine.enqueueInputs('human', [encodeInput({ seq: seq++, mx: 0, mz: 0, ax: 0, az: side * 2, buttons })]);
      engine.step();
      for (const p of engine.players) {
        if (p !== human) closest = Math.min(closest, Math.hypot(p.sim.x - human.sim.x, p.sim.z - human.sim.z));
      }
    }
    expect(engine.lastToucherId).toBe('human');
    expect(closest).toBeGreaterThan(1.6);
  });

  it('the bot in front of the attacker goes up to block, in 2v2 too', () => {
    seedRandom(5);
    const engine = drillTeam(2);
    const bot = engine.getPlayer('bot-1')!;
    opponentSetsTo(engine, bot.sim.x);
    expect(botBlocks(engine, 60 * 3)).toBe(true);
    expect(bot.sim.grounded).toBe(false);
  });

  it('no bot crosses over to block in front of a human', () => {
    seedRandom(5);
    const engine = drillTeam(4, 0);
    opponentSetsTo(engine, engine.getPlayer('human')!.sim.x);
    expect(botBlocks(engine, 60 * 3)).toBe(false);
  });

  it.each([2, 3] satisfies TeamSize[])('plays real rallies with %i players per team', (size) => {
    let points = 0;
    const engine = new MatchEngine({ onPoint: () => points++ });
    engine.layout = TEAM_LAYOUTS[size];
    fillBots(engine);
    expect(engine.players).toHaveLength(size * 2);
    engine.startMatch();
    // Small teams play longer rallies: simulate 5 minutes.
    for (let i = 0; i < 60 * 300; i++) engine.step();
    expect(points).toBeGreaterThan(4);
    expect(engine.score[0] + engine.score[1]).toBe(points);
  });

  it('waits for the human server to toss, then serves on the next click', () => {
    const engine = new MatchEngine();
    engine.addPlayer('human', 'Human', Team.A, false, SERVER_SLOT);
    fillBots(engine, { team: Team.A, slot: SERVER_SLOT });
    engine.startMatch();
    for (let i = 0; i < 60 * 3; i++) engine.step();
    expect(engine.phase).toBe(MatchPhase.PreServe);
    expect(engine.serverId).toBe('human');
    expect(engine.ball.mode).toBe(BallMode.Held);

    let seq = 1;
    const send = (buttons: number): void => {
      engine.enqueueInputs('human', [encodeInput({ seq: seq++, mx: 0, mz: 0, ax: 0, az: 6, buttons })]);
      engine.step();
    };
    send(Buttons.PrimaryPressed);
    expect(engine.phase).toBe(MatchPhase.Rally);
    expect(engine.getPlayer('human')?.sim.serveState).toBe(ServeState.Tossed);

    // Keep clicking until the tossed ball comes down into the bump zone.
    for (let i = 0; i < 90 && engine.serveInProgress; i++) send(i % 30 === 0 ? Buttons.PrimaryPressed : 0);
    expect(engine.serveInProgress).toBe(false);
    expect(engine.touchTeam).toBe(Team.A);
    expect(engine.trajectory.landZ).toBeGreaterThan(0);
  });

  describe('a ball straight from the opponents serve', () => {
    /** A team B player in the air at the net, already swinging or blocking, meets a ball coming over it. */
    const meetAtTheNet = (action: PlayerAction, fromServe: boolean): string[] => {
      const touchers: string[] = [];
      const engine = new MatchEngine({ onTouch: (player) => touchers.push(player.id) });
      engine.drills = true;
      engine.addPlayer('server', 'Server', Team.A, false, SERVER_SLOT);
      const { sim } = engine.addPlayer('jumper', 'Jumper', Team.B, false, 0);
      engine.servingTeam = Team.A;
      teleportPlayer(sim, 0, teamSide(Team.B) * 0.4, Math.PI);
      Object.assign(sim, { y: 0.8, grounded: false, action, actionTime: 0, airActionUsed: true });
      engine.launchBall({ x: 0, y: 3.1, z: -0.3, vx: 0, vy: 0, vz: 12 }, NO_TEAM, 0);
      engine.ballFromServe = fromServe;
      for (let i = 0; i < 10; i++) engine.step();
      return touchers;
    };

    it('cannot be spiked', () => {
      expect(meetAtTheNet(PlayerAction.Spike, false)).toEqual(['jumper']);
      expect(meetAtTheNet(PlayerAction.Spike, true)).toEqual([]);
    });

    it('cannot be blocked', () => {
      expect(meetAtTheNet(PlayerAction.Block, false)).toEqual(['jumper']);
      expect(meetAtTheNet(PlayerAction.Block, true)).toEqual([]);
    });
  });

  describe('a serve that does not cross the net', () => {
    /** Team A's human server tosses and bumps a float serve toward (0, az); teammates are in `mates`. */
    const shortServe = (mates: string[]) => {
      const points: { team: Team; reason: PointReason; culprit?: string }[] = [];
      const touchers: string[] = [];
      const engine = new MatchEngine({
        onTouch: (player) => touchers.push(player.id),
        onPoint: (team, reason, culprit) => points.push({ team, reason, culprit: culprit?.id }),
      });
      engine.addPlayer('server', 'Server', Team.A, false, SERVER_SLOT);
      for (const id of mates) engine.addPlayer(id, 'Mate', Team.A, false, 0);
      fillBots(engine, { team: Team.A, slot: SERVER_SLOT });
      engine.startMatch();
      while (engine.phase !== MatchPhase.PreServe) engine.step();
      let seq = 1;
      // Aimed 6 m short of the net, on the server's own side.
      const ownSide = teamSide(Team.A) * 6;
      const send = (buttons: number): void => {
        engine.enqueueInputs('server', [encodeInput({ seq: seq++, mx: 0, mz: 0, ax: 0, az: ownSide, buttons })]);
        engine.step();
      };
      send(Buttons.PrimaryPressed);
      for (let i = 0; i < 90 && engine.serveInProgress; i++) send(i % 30 === 0 ? Buttons.PrimaryPressed : 0);
      return { engine, points, touchers, send };
    };

    it('is a serve fault, and no teammate bot plays it', () => {
      const { engine, points, touchers, send } = shortServe([]);
      expect(engine.serveOnOwnSide).toBe(true);
      for (let i = 0; i < 60 * 3 && points.length === 0; i++) send(0);
      expect(touchers).toEqual(['server']);
      expect(points).toEqual([{ team: Team.B, reason: PointReason.ServeFault, culprit: 'server' }]);
    });

    it('is a fault the moment a teammate plays it', () => {
      const { engine, points } = shortServe(['mate']);
      const mate = engine.getPlayer('mate')!;
      const contact = findDescendingSample(engine.trajectory, 1.15);
      teleportPlayer(mate.sim, engine.trajectory.xs[contact], engine.trajectory.zs[contact], 0);
      let seq = 1;
      for (let i = 0; i < 60 * 3 && points.length === 0; i++) {
        const b = engine.ball;
        const overlap = hitZoneOverlap(mate.sim, HitKind.Bump, b.x, b.y, b.z);
        const buttons = b.vy < 0 && overlap >= 0 && overlap <= 0.8 ? Buttons.PrimaryPressed : 0;
        engine.enqueueInputs('mate', [encodeInput({ seq: seq++, mx: 0, mz: 0, ax: 0, az: 6, buttons })]);
        engine.step();
      }
      expect(points).toEqual([{ team: Team.B, reason: PointReason.ServeFault, culprit: 'mate' }]);
    });
  });

  it('ignores inputs with stale sequence numbers', () => {
    const engine = new MatchEngine();
    const human = engine.addPlayer('human', 'Human', Team.A, false, 0);
    engine.enqueueInputs('human', [encodeInput({ seq: 3, mx: 1, mz: 0, ax: 0, az: 0, buttons: 0 })]);
    engine.enqueueInputs('human', [
      encodeInput({ seq: 2, mx: 1, mz: 0, ax: 0, az: 0, buttons: 0 }),
      ['bad'],
      encodeInput({ seq: 4, mx: 1, mz: 0, ax: 0, az: 0, buttons: 0 }),
    ]);
    expect(human.inputQueue.map((i) => i.seq)).toEqual([3, 4]);
  });

  it('a gap in the inputs keeps a charge held instead of firing it', () => {
    const engine = new MatchEngine();
    const human = engine.addPlayer('human', 'Human', Team.A, false, 0);
    let seq = 1;
    const send = (buttons: number): void => {
      engine.enqueueInputs('human', [encodeInput({ seq: seq++, mx: 0, mz: 0, ax: 0, az: 5, buttons })]);
      engine.step();
    };
    for (let i = 0; i < 10; i++) send(Buttons.JumpHeld);
    for (let i = 0; i < 60; i++) engine.step();
    expect(human.sim.grounded).toBe(true);
    expect(human.sim.charge).toBe(ChargeKind.Jump);
    send(0);
    expect(human.sim.grounded).toBe(false);
  });
});
