import type { PrismaClient } from '@prisma/client';
import { inject, injectable } from 'tsyringe';

import { PRISMA_CLIENT } from '../../database/container.js';
import { UserEntity } from '../entities/user.entity.js';

interface UserWrite {
  name?: string;
  email?: string;
  passwordHash?: string;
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

  async create(data: Required<UserWrite>): Promise<UserEntity> {
    return UserEntity.fromModel(await this.prisma.user.create({ data }));
  }

  async update(id: string, data: UserWrite): Promise<UserEntity> {
    return UserEntity.fromModel(await this.prisma.user.update({ where: { id }, data }));
  }
}
