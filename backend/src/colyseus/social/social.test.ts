import { describe, expect, it } from 'vitest';

import { ALONE_TIMEOUT_MS, FILL_WITH_BOTS_AFTER_MS, Matchmaker } from './Matchmaker.js';
import { INVITE_TTL_MS, PartyError, PartyManager } from './PartyManager.js';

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
});

describe('Matchmaker', () => {
  it('starts at once when both teams are full, with solo players split across teams', () => {
    const queue = new Matchmaker();
    queue.join({ id: 'a', userIds: ['a'], teamSize: 2, since: 0 });
    queue.join({ id: 'b', userIds: ['b'], teamSize: 2, since: 1 });
    queue.join({ id: 'c', userIds: ['c'], teamSize: 2, since: 2 });
    expect(queue.takeMatches(3)).toEqual([]);
    queue.join({ id: 'd', userIds: ['d'], teamSize: 2, since: 3 });
    expect(queue.takeMatches(4)).toEqual([
      {
        teamSize: 2,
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
    queue.join({ id: 'party', userIds: ['a', 'b'], teamSize: 3, since: 0 });
    // Without opponents a party waits as long as a lone player.
    expect(queue.takeMatches(FILL_WITH_BOTS_AFTER_MS)).toEqual([]);
    queue.join({ id: 'c', userIds: ['c'], teamSize: 3, since: 5 });
    expect(queue.takeMatches(FILL_WITH_BOTS_AFTER_MS - 1)).toEqual([]);
    expect(queue.takeMatches(FILL_WITH_BOTS_AFTER_MS)).toEqual([{ teamSize: 3, teams: [['a', 'b'], ['c']] }]);
  });

  it('a lone player starts with bots after the alone timeout, formats never mix', () => {
    const queue = new Matchmaker();
    queue.join({ id: 'a', userIds: ['a'], teamSize: 4, since: 0 });
    queue.join({ id: 'b', userIds: ['b'], teamSize: 2, since: 0 });
    expect(queue.searching(4)).toBe(1);
    expect(queue.takeMatches(FILL_WITH_BOTS_AFTER_MS)).toEqual([]);
    expect(queue.takeMatches(ALONE_TIMEOUT_MS)).toHaveLength(2);
  });

  it('leaving removes the whole party', () => {
    const queue = new Matchmaker();
    queue.join({ id: 'party', userIds: ['a', 'b'], teamSize: 2, since: 0 });
    queue.leave('b');
    expect(queue.groupOf('a')).toBeUndefined();
    expect(queue.searching(2)).toBe(0);
  });
});
