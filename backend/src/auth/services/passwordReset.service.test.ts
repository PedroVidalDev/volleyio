import 'reflect-metadata';

import { describe, expect, it } from 'vitest';

import { AppError } from '../../errors/AppError.js';
import type { MailService } from '../../mail/services/mail.service.js';
import type { MailMessage } from '../../mail/types.js';
import type { UserRepository } from '../../user/repositories/user.repository.js';
import type { UserService } from '../../user/services/user.service.js';
import { PasswordResetTokenEntity } from '../entities/passwordResetToken.entity.js';
import type { PasswordResetTokenRepository } from '../repositories/passwordResetToken.repository.js';
import { PasswordResetService } from './passwordReset.service.js';

function setup() {
  const rows: Array<{ id: string; userId: string; tokenHash: string; expiresAt: Date; usedAt: null; createdAt: Date }> =
    [];
  const tokens = {
    create: async (data: { userId: string; tokenHash: string; expiresAt: Date }) => {
      const row = { id: `t${rows.length}`, usedAt: null, createdAt: new Date(), ...data };
      rows.push(row);
      return PasswordResetTokenEntity.fromModel(row);
    },
    findByHash: async (hash: string) =>
      rows.filter((r) => r.tokenHash === hash).map((r) => PasswordResetTokenEntity.fromModel(r))[0],
    findLatestForUser: async (userId: string) =>
      rows.filter((r) => r.userId === userId).map((r) => PasswordResetTokenEntity.fromModel(r))[0],
    deleteForUser: async (userId: string) => {
      for (let i = rows.length - 1; i >= 0; i--) if (rows[i].userId === userId) rows.splice(i, 1);
    },
  } as unknown as PasswordResetTokenRepository;
  const users = {
    findByEmail: async (email: string) =>
      email === 'ana@example.test' ? { id: 'ana', name: 'Ana', email } : undefined,
  } as unknown as UserRepository;
  const passwords: Array<[string, string]> = [];
  const userService = {
    setPassword: async (userId: string, password: string) => {
      passwords.push([userId, password]);
    },
  } as unknown as UserService;
  const sent: MailMessage[] = [];
  const mail = { send: async (message: MailMessage) => void sent.push(message) } as unknown as MailService;
  return { service: new PasswordResetService(users, userService, tokens, mail), rows, sent, passwords };
}

const tokenFrom = (message: MailMessage) => /token=([\w-]+)/.exec(message.text)?.[1] ?? '';

describe('PasswordResetService', () => {
  it('e-mails a link, stores only its hash and accepts it once', async () => {
    const { service, rows, sent, passwords } = setup();
    await service.requestReset('ana@example.test');
    expect(sent).toHaveLength(1);
    const token = tokenFrom(sent[0]);
    expect(token.length).toBeGreaterThan(20);
    expect(rows[0].tokenHash).not.toContain(token);

    await service.resetPassword(token, 'nova-senha');
    expect(passwords).toEqual([['ana', 'nova-senha']]);
    await expect(service.resetPassword(token, 'outra-senha')).rejects.toBeInstanceOf(AppError);
  });

  it('says nothing about unknown e-mails and throttles repeated requests', async () => {
    const { service, sent } = setup();
    await service.requestReset('ninguem@example.test');
    expect(sent).toHaveLength(0);
    await service.requestReset('ana@example.test');
    await service.requestReset('ana@example.test');
    expect(sent).toHaveLength(1);
  });

  it('rejects expired links', async () => {
    const { service, rows, sent } = setup();
    await service.requestReset('ana@example.test');
    rows[0].expiresAt = new Date(Date.now() - 1000);
    await expect(service.resetPassword(tokenFrom(sent[0]), 'nova-senha')).rejects.toMatchObject({ status: 400 });
  });
});
