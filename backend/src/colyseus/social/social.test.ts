import { describe, expect, it } from 'vitest';

import {
  ALONE_TIMEOUT_MS,
  FILL_WITH_BOTS_AFTER_MS,
  Matchmaker,
  NOBODY_LEFT_AFTER_MS,
  type QueueGroup,
} from './Matchmaker.js';
import { INVITE_TTL_MS, PartyError, PartyManager } from './PartyManager.js';

/** Someone else is online and free in each queue: the searches keep waiting for them. */
const SOMEONE_IDLE = { ranked: 1, friendly: 1 };
const NOBODY_IDLE = { ranked: 0, friendly: 0 };

function group(id: string, userIds: string[], teamSize: QueueGroup['teamSize'], since: number, ranked = true) {
  return { id, userIds, teamSize, since, ranked };
}

describe('PartyManager', () => {
  it('creates a party on the first invite and adds the friend when they accept', () => {
    const parties = new PartyManager();
    const invite = parties.invite('ana', 'bia', 0);
    expect(parties.partyOf('ana')?.members).toEqual(['ana']);
    expect(parties.invitesTo('bia')).toHaveLength(1);
    parties.respond(invite.id, 'bia', true, 1);
    expect(parties.partyOf('bia')?.members).toEqual(['ana', 'bia']);
    expect(parties.partyOf('bia')?.leaderId).toBe('ana');
  });

  it('dissolves a lone party when its only invite is declined or expires', () => {
    const parties = new PartyManager();
    const invite = parties.invite('ana', 'bia', 0);
    parties.respond(invite.id, 'bia', false, 1);
    expect(parties.partyOf('ana')).toBeUndefined();
    parties.invite('ana', 'caio', 0);
    expect(parties.expire(INVITE_TTL_MS)).toHaveLength(1);
    expect(parties.partyOf('ana')).toBeUndefined();
  });

  it('only the leader invites and kicks; the next member leads when the leader leaves', () => {
    const parties = new PartyManager();
    parties.respond(parties.invite('ana', 'bia', 0).id, 'bia', true, 0);
    parties.respond(parties.invite('ana', 'caio', 0).id, 'caio', true, 0);
    expect(() => parties.invite('bia', 'duda', 0)).toThrow(PartyError);
    expect(() => parties.kick('bia', 'caio')).toThrow(PartyError);
    parties.kick('ana', 'caio');
    expect(parties.partyOf('caio')).toBeUndefined();
    parties.leave('ana');
    expect(parties.partyOf('bia')).toBeUndefined();
  });

  it('caps the party at four players, counting pending invites', () => {
    const parties = new PartyManager();
    parties.invite('ana', 'bia', 0);
    parties.invite('ana', 'caio', 0);
    parties.invite('ana', 'duda', 0);
    expect(() => parties.invite('ana', 'eva', 0)).toThrow('A party está cheia.');
  });

  it('accepting another invite moves the player to the new party', () => {
    const parties = new PartyManager();
    parties.respond(parties.invite('ana', 'bia', 0).id, 'bia', true, 0);
    parties.respond(parties.invite('caio', 'bia', 0).id, 'bia', true, 0);
    expect(parties.partyOf('bia')?.leaderId).toBe('caio');
    expect(parties.partyOf('ana')).toBeUndefined();
  });

  it('a created party waits open for its leader alone, and others join with its code', () => {
    const parties = new PartyManager();
    const party = parties.create('ana');
    expect(party.code).toMatch(/^[A-Z0-9]{6}$/);
    expect(parties.partyOf('ana')?.members).toEqual(['ana']);
    expect(() => parties.create('ana')).toThrow(PartyError);

    parties.joinByCode('bia', party.code);
    expect(parties.partyOf('bia')).toBe(party);
    parties.leave('bia');
    // Still open for the next player with the code.
    expect(parties.partyOf('ana')).toBe(party);
    parties.leave('ana');
    expect(parties.partyOf('ana')).toBeUndefined();
    expect(() => parties.joinByCode('caio', party.code)).toThrow('Party não encontrada. Confira o código.');
  });

  it('joining by code leaves the old party and answers a pending invite to the new one', () => {
    const parties = new PartyManager();
    parties.respond(parties.invite('ana', 'bia', 0).id, 'bia', true, 0);
    const caio = parties.create('caio');
    parties.invite('caio', 'bia', 0);
    parties.joinByCode('bia', caio.code);
    expect(parties.partyOf('bia')?.leaderId).toBe('caio');
    expect(parties.partyOf('ana')).toBeUndefined();
    expect(parties.invitesTo('bia')).toEqual([]);
  });

  it('a kicked player cannot come back with the code, and a full party takes no one', () => {
    const parties = new PartyManager();
    const party = parties.create('ana');
    for (const id of ['bia', 'caio', 'duda']) parties.joinByCode(id, party.code);
    expect(() => parties.joinByCode('eva', party.code)).toThrow('A party está cheia.');
    parties.kick('ana', 'duda');
    expect(() => parties.joinByCode('duda', party.code)).toThrow('Você foi removido dessa party.');
    parties.joinByCode('eva', party.code);
    expect(parties.partyOf('eva')).toBe(party);
  });

  it('codes are unique among open parties', () => {
    const parties = new PartyManager();
    const codes = new Set(['a', 'b', 'c', 'd', 'e'].map((id) => parties.create(id).code));
    expect(codes.size).toBe(5);
  });
});

describe('Matchmaker', () => {
  it('starts at once when both teams are full, with solo players split across teams', () => {
    const queue = new Matchmaker();
    queue.join(group('a', ['a'], 2, 0));
    queue.join(group('b', ['b'], 2, 1));
    queue.join(group('c', ['c'], 2, 2));
    expect(queue.takeMatches(3, SOMEONE_IDLE)).toEqual([]);
    queue.join(group('d', ['d'], 2, 3));
    expect(queue.takeMatches(4, SOMEONE_IDLE)).toEqual([
      {
        teamSize: 2,
        ranked: true,
        teams: [
          ['a', 'c'],
          ['b', 'd'],
        ],
      },
    ]);
    expect(queue.groupOf('a')).toBeUndefined();
  });

  it('keeps a party on one team and fills with bots after the wait', () => {
    const queue = new Matchmaker();
    queue.join(group('party', ['a', 'b'], 3, 0));
    // Without opponents a party waits as long as a lone player.
    expect(queue.takeMatches(FILL_WITH_BOTS_AFTER_MS, SOMEONE_IDLE)).toEqual([]);
    queue.join(group('c', ['c'], 3, 5));
    expect(queue.takeMatches(FILL_WITH_BOTS_AFTER_MS - 1, SOMEONE_IDLE)).toEqual([]);
    expect(queue.takeMatches(FILL_WITH_BOTS_AFTER_MS, SOMEONE_IDLE)).toEqual([
      { teamSize: 3, ranked: true, teams: [['a', 'b'], ['c']] },
    ]);
  });

  it('a lone player starts with bots after the alone timeout, formats never mix', () => {
    const queue = new Matchmaker();
    queue.join(group('a', ['a'], 4, 0));
    queue.join(group('b', ['b'], 2, 0));
    expect(queue.searching(4, true)).toBe(1);
    expect(queue.takeMatches(FILL_WITH_BOTS_AFTER_MS, SOMEONE_IDLE)).toEqual([]);
    expect(queue.takeMatches(ALONE_TIMEOUT_MS, SOMEONE_IDLE)).toHaveLength(2);
  });

  it('leaving removes the whole party', () => {
    const queue = new Matchmaker();
    queue.join(group('party', ['a', 'b'], 2, 0));
    queue.leave('b');
    expect(queue.groupOf('a')).toBeUndefined();
    expect(queue.searching(2, true)).toBe(0);
  });

  it('groups with a guest only meet groups with a guest, and ranked ones only ranked ones', () => {
    const queue = new Matchmaker();
    queue.join(group('a', ['a'], 2, 0));
    queue.join(group('guest1', ['guest1'], 2, 1, false));
    queue.join(group('b', ['b'], 2, 2));
    queue.join(group('mixed', ['c', 'guest2'], 2, 3, false));
    expect(queue.searching(2, true)).toBe(2);
    expect(queue.searching(2, false)).toBe(3);
    // A full 2v2 needs four players: neither queue has them, though four searched each format.
    expect(queue.takeMatches(10, SOMEONE_IDLE)).toEqual([]);
    expect(queue.takeMatches(FILL_WITH_BOTS_AFTER_MS + 3, SOMEONE_IDLE)).toEqual([
      { teamSize: 2, ranked: true, teams: [['a'], ['b']] },
      { teamSize: 2, ranked: false, teams: [['guest1'], ['c', 'guest2']] },
    ]);
  });

  it('starts with bots shortly when nobody online could still join', () => {
    const queue = new Matchmaker();
    queue.join(group('guest', ['guest'], 4, 0, false));
    expect(queue.takeMatches(NOBODY_LEFT_AFTER_MS - 1, NOBODY_IDLE)).toEqual([]);
    // Free accounts cannot join a friendly search: still nobody for it.
    expect(queue.takeMatches(NOBODY_LEFT_AFTER_MS, { ranked: 3, friendly: 0 })).toEqual([
      { teamSize: 4, ranked: false, teams: [['guest'], []] },
    ]);
  });

  it('keeps waiting while someone free could still join, until the usual timeout', () => {
    const queue = new Matchmaker();
    queue.join(group('a', ['a'], 3, 0));
    expect(queue.takeMatches(NOBODY_LEFT_AFTER_MS, SOMEONE_IDLE)).toEqual([]);
    expect(queue.takeMatches(ALONE_TIMEOUT_MS - 1, SOMEONE_IDLE)).toEqual([]);
    expect(queue.takeMatches(ALONE_TIMEOUT_MS, SOMEONE_IDLE)).toHaveLength(1);
  });

  it('groups that cannot fit together each start with bots when nobody is left', () => {
    const queue = new Matchmaker();
    queue.join(group('p4', ['a', 'b', 'c', 'd'], 4, 0));
    queue.join(group('p3', ['e', 'f', 'g'], 4, 1));
    queue.join(group('p2', ['h', 'i'], 4, 2));
    expect(queue.takeMatches(NOBODY_LEFT_AFTER_MS + 2, NOBODY_IDLE)).toEqual([
      {
        teamSize: 4,
        ranked: true,
        teams: [
          ['a', 'b', 'c', 'd'],
          ['e', 'f', 'g'],
        ],
      },
      { teamSize: 4, ranked: true, teams: [['h', 'i'], []] },
    ]);
  });
});
