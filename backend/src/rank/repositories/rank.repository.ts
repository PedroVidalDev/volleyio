import type { PrismaClient } from '@prisma/client';
import { clampRankPoints } from '@volleyio/shared';
import { inject, injectable } from 'tsyringe';

import { PRISMA_CLIENT } from '../../database/container.js';

export interface RankChange {
  before: number;
  after: number;
}

/** Prisma persistence for the players' rank points. */
@injectable()
export class RankRepository {
  constructor(@inject(PRISMA_CLIENT) private readonly prisma: PrismaClient) {}

  /** Adds `delta` within the ladder's bounds; undefined when the user no longer exists. */
  async addPoints(userId: string, delta: number): Promise<RankChange | undefined> {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId }, select: { rankPoints: true } });
      if (!user) return undefined;
      const after = clampRankPoints(user.rankPoints + delta);
      await tx.user.update({ where: { id: userId }, data: { rankPoints: after } });
      return { before: user.rankPoints, after };
    });
  }
}
