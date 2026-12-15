import type { PrismaClient } from '@prisma/client';
import { inject, injectable } from 'tsyringe';

import { PRISMA_CLIENT } from '../../database/container.js';
import { UserEntity } from '../entities/user.entity.js';

interface UserCreate {
  name: string;
  email: string;
  passwordHash: string;
  friendCode: string;
}

interface UserWrite {
  name?: string;
  email?: string;
  passwordHash?: string;
  /** Invalidates every session token issued before this write. */
  endOtherSessions?: boolean;
}

/** Prisma persistence for users; returns domain entities only. */
@injectable()
export class UserRepository {
  constructor(@inject(PRISMA_CLIENT) private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<UserEntity | undefined> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row ? UserEntity.fromModel(row) : undefined;
  }

  async findByEmail(email: string): Promise<UserEntity | undefined> {
    const row = await this.prisma.user.findUnique({ where: { email } });
    return row ? UserEntity.fromModel(row) : undefined;
  }

  async findByName(name: string): Promise<UserEntity | undefined> {
    const row = await this.prisma.user.findUnique({ where: { name } });
    return row ? UserEntity.fromModel(row) : undefined;
  }

  async findByFriendCode(friendCode: string): Promise<UserEntity | undefined> {
    const row = await this.prisma.user.findUnique({ where: { friendCode } });
    return row ? UserEntity.fromModel(row) : undefined;
  }

  async create(data: UserCreate): Promise<UserEntity> {
    return UserEntity.fromModel(await this.prisma.user.create({ data }));
  }

  async update(id: string, { endOtherSessions, ...data }: UserWrite): Promise<UserEntity> {
    const row = await this.prisma.user.update({
      where: { id },
      data: { ...data, sessionVersion: endOtherSessions ? { increment: 1 } : undefined },
    });
    return UserEntity.fromModel(row);
  }
}
