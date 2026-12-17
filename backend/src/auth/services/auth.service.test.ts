import 'reflect-metadata';

import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';

import { AppError } from '../../errors/AppError.js';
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
    findByName: async (name: string) => (name === ana.name ? ana : undefined),
  } as unknown as UserRepository;
  return new AuthService(users);
}

describe('AuthService guests', () => {
  it('a guest gets a new id and the chosen name, and only game connections accept the token', async () => {
    const auth = setup();
    const { token, guest } = await auth.loginAsGuest({ name: 'Bia' });
    expect(guest.id).toMatch(/^guest-/);
    expect(guest.name).toBe('Bia');
    expect(await auth.verifyPlayer(token)).toEqual({ id: guest.id, name: 'Bia', guest: true });
    // Account routes (profile, friends) refuse it.
    expect(await auth.verifySession(token)).toBeUndefined();
  });

  it('two guests with the same name are still different players', async () => {
    const auth = setup();
    const first = await auth.loginAsGuest({ name: 'Bia' });
    const second = await auth.loginAsGuest({ name: 'Bia' });
    expect(first.guest.id).not.toBe(second.guest.id);
  });

  it("refuses an account's name", async () => {
    await expect(setup().loginAsGuest({ name: 'Ana' })).rejects.toMatchObject({ status: 409 });
    await expect(setup().loginAsGuest({ name: 'Ana' })).rejects.toBeInstanceOf(AppError);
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
