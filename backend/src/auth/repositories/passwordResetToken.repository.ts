import type { PrismaClient } from '@prisma/client';
import { inject, injectable } from 'tsyringe';

import { PRISMA_CLIENT } from '../../database/container.js';
import { PasswordResetTokenEntity } from '../entities/passwordResetToken.entity.js';

/** Prisma persistence for recovery tokens (stored by hash only). */
@injectable()
export class PasswordResetTokenRepository {
  constructor(@inject(PRISMA_CLIENT) private readonly prisma: PrismaClient) {}

  async create(data: { userId: string; tokenHash: string; expiresAt: Date }): Promise<PasswordResetTokenEntity> {
    return PasswordResetTokenEntity.fromModel(await this.prisma.passwordResetToken.create({ data }));
  }

  async findByHash(tokenHash: string): Promise<PasswordResetTokenEntity | undefined> {
    const row = await this.prisma.passwordResetToken.findUnique({ where: { tokenHash } });
    return row ? PasswordResetTokenEntity.fromModel(row) : undefined;
  }

  async findLatestForUser(userId: string): Promise<PasswordResetTokenEntity | undefined> {
    const row = await this.prisma.passwordResetToken.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' } });
    return row ? PasswordResetTokenEntity.fromModel(row) : undefined;
  }

  async deleteForUser(userId: string): Promise<void> {
    await this.prisma.passwordResetToken.deleteMany({ where: { userId } });
  }
}
