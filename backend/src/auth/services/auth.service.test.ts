import 'reflect-metadata';

import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';

import { UserEntity } from '../../user/entities/user.entity.js';
import type { UserRepository } from '../../user/repositories/user.repository.js';
import { AuthService } from './auth.service.js';

const ana = UserEntity.fromModel({
  id: 'ana',
  name: 'Ana',
  email: 'ana@example.test',
  passwordHash: 'hash',
  friendCode: '123456',
  sessionVersion: 0,
  rankPoints: 0,
  createdAt: new Date(),
});

function setup() {
  const users = {
    findById: async (id: string) => (id === ana.id ? ana : undefined),
  } as unknown as UserRepository;
  return new AuthService(users);
}

describe('AuthService guests', () => {
  it('a guest gets a new id and the chosen name, and only game connections accept the token', async () => {
    const auth = setup();
    const { token, guest } = auth.loginAsGuest({ name: 'Bia' });
    expect(guest.id).toMatch(/^guest-/);
    expect(guest.name).toBe('Bia');
    expect(await auth.verifyPlayer(token)).toEqual({ id: guest.id, name: 'Bia', guest: true });
    // Account routes (profile, friends) refuse it.
    expect(await auth.verifySession(token)).toBeUndefined();
  });

  it('two guests with the same name are still different players', () => {
    const auth = setup();
    const first = auth.loginAsGuest({ name: 'Bia' });
    const second = auth.loginAsGuest({ name: 'Bia' });
    expect(first.guest.id).not.toBe(second.guest.id);
  });

  it("may take an account's name and still plays as a guest, never as the account", async () => {
    const auth = setup();
    const { token, guest } = auth.loginAsGuest({ name: 'Ana' });
    expect(guest.id).not.toBe(ana.id);
    expect(await auth.verifyPlayer(token)).toEqual({ id: guest.id, name: 'Ana', guest: true });
    expect(await auth.verifySession(token)).toBeUndefined();
  });

  it('an account token is a player but never a guest', async () => {
    const auth = setup();
    const { token } = auth.createSession(ana);
    expect(await auth.verifyPlayer(token)).toEqual({ id: 'ana', name: 'Ana', guest: false });
  });

  it('refuses a guest token signed with another secret', async () => {
    const forged = jwt.sign({ sub: 'guest-x', name: 'Ana', guest: true }, 'not-the-server-secret');
    expect(await setup().verifyPlayer(forged)).toBeUndefined();
  });
});
