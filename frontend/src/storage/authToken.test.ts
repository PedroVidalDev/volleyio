import { describe, expect, it } from 'vitest';

import { decodeGuest } from './authToken';

/** Unsigned token with these claims: decodeGuest never checks signatures (the server does). */
function tokenWith(claims: object): string {
  const bytes = new TextEncoder().encode(JSON.stringify(claims));
  const base64 = btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `header.${base64}.signature`;
}

const inAnHour = Math.floor(Date.now() / 1000) + 3600;

describe('decodeGuest', () => {
  it('reads the id and an accented name of a valid guest token', () => {
    const token = tokenWith({ sub: 'guest-1', name: 'João Ãvila', guest: true, exp: inAnHour });
    expect(decodeGuest(token)).toEqual({ id: 'guest-1', name: 'João Ãvila' });
  });

  it('ignores account tokens, expired guest tokens and garbage', () => {
    expect(decodeGuest(tokenWith({ sub: 'u1', name: 'Ana', email: 'a@b.c', ver: 0, exp: inAnHour }))).toBeNull();
    expect(decodeGuest(tokenWith({ sub: 'guest-1', name: 'Bia', guest: true, exp: 1 }))).toBeNull();
    expect(decodeGuest('not-a-token')).toBeNull();
  });
});
