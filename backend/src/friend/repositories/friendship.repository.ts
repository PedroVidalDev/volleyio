import type { PrismaClient } from '@prisma/client';
import { inject, injectable } from 'tsyringe';

import { PRISMA_CLIENT } from '../../database/container.js';
import { FriendshipEntity, FriendshipStatus } from '../entities/friendship.entity.js';

const PUBLIC_USER = { select: { id: true, name: true, friendCode: true, rankPoints: true } } as const;
const WITH_USERS = { requester: PUBLIC_USER, addressee: PUBLIC_USER } as const;

/** Prisma persistence for friendships and friend requests; returns domain entities only. */
@injectable()
export class FriendshipRepository {
  constructor(@inject(PRISMA_CLIENT) private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<FriendshipEntity | undefined> {
    const row = await this.prisma.friendship.findUnique({ where: { id }, include: WITH_USERS });
    return row ? FriendshipEntity.fromModel(row) : undefined;
  }

  /** The row linking two players, whoever sent the request. */
  async findBetween(a: string, b: string): Promise<FriendshipEntity | undefined> {
    const row = await this.prisma.friendship.findFirst({
      where: {
        OR: [
          { requesterId: a, addresseeId: b },
          { requesterId: b, addresseeId: a },
        ],
      },
      include: WITH_USERS,
    });
    return row ? FriendshipEntity.fromModel(row) : undefined;
  }

  async listForUser(userId: string): Promise<FriendshipEntity[]> {
    const rows = await this.prisma.friendship.findMany({
      where: { OR: [{ requesterId: userId }, { addresseeId: userId }] },
      include: WITH_USERS,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((row) => FriendshipEntity.fromModel(row));
  }

  async create(requesterId: string, addresseeId: string): Promise<FriendshipEntity> {
    const row = await this.prisma.friendship.create({ data: { requesterId, addresseeId }, include: WITH_USERS });
    return FriendshipEntity.fromModel(row);
  }

  async accept(id: string): Promise<void> {
    await this.prisma.friendship.update({ where: { id }, data: { status: FriendshipStatus.Accepted } });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.friendship.delete({ where: { id } });
  }
}
