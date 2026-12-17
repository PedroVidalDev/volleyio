import 'reflect-metadata';

import { describe, expect, it } from 'vitest';

import { AppError } from '../../errors/AppError.js';
import type { UserRepository } from '../../user/repositories/user.repository.js';
import { FriendshipEntity, FriendshipStatus } from '../entities/friendship.entity.js';
import { FriendEvents } from '../events/friendEvents.js';
import type { FriendshipRepository } from '../repositories/friendship.repository.js';
import { FriendService } from './friend.service.js';

const PLAYERS = [
  { id: 'ana', name: 'Ana', friendCode: '111111', rankPoints: 0 },
  { id: 'bia', name: 'Bia', friendCode: '222222', rankPoints: 340 },
  { id: 'caio', name: 'Caio', friendCode: '333333', rankPoints: 780 },
];

/** In-memory stand-ins for the Prisma repositories. */
function setup() {
  const rows: Array<{ id: string; requesterId: string; addresseeId: string; status: string; createdAt: Date }> = [];
  const player = (id: string) => PLAYERS.find((p) => p.id === id)!;
  const toEntity = (row: (typeof rows)[number]) =>
    FriendshipEntity.fromModel({ ...row, requester: player(row.requesterId), addressee: player(row.addresseeId) });
  const friendships = {
    findById: async (id: string) => rows.filter((r) => r.id === id).map(toEntity)[0],
    findBetween: async (a: string, b: string) =>
      rows
        .filter((r) => (r.requesterId === a && r.addresseeId === b) || (r.requesterId === b && r.addresseeId === a))
        .map(toEntity)[0],
    listForUser: async (userId: string) =>
      rows.filter((r) => r.requesterId === userId || r.addresseeId === userId).map(toEntity),
    create: async (requesterId: string, addresseeId: string) => {
      const row = {
        id: `f${rows.length}`,
        requesterId,
        addresseeId,
        status: FriendshipStatus.Pending,
        createdAt: new Date(),
      };
      rows.push(row);
      return toEntity(row);
    },
    accept: async (id: string) => {
      rows.find((r) => r.id === id)!.status = FriendshipStatus.Accepted;
    },
    delete: async (id: string) => {
      rows.splice(
        rows.findIndex((r) => r.id === id),
        1,
      );
    },
  } as unknown as FriendshipRepository;
  const users = {
    findByFriendCode: async (code: string) => PLAYERS.find((p) => p.friendCode === code),
  } as unknown as UserRepository;
  const events = new FriendEvents();
  const notified: string[][] = [];
  events.onChanged((ids) => notified.push(ids));
  return { service: new FriendService(friendships, users, events), notified };
}

async function expectAppError(promise: Promise<unknown>, status: number) {
  await expect(promise).rejects.toBeInstanceOf(AppError);
  await expect(promise).rejects.toMatchObject({ status });
}

describe('FriendService', () => {
  it('sends a request by code, then the other player accepts it', async () => {
    const { service, notified } = setup();
    expect(await service.sendRequest('ana', '222222')).toBe('sent');
    const bia = await service.overview('bia');
    expect(bia.incoming.map((r) => r.user.name)).toEqual(['Ana']);
    expect((await service.overview('ana')).outgoing).toHaveLength(1);

    await service.acceptRequest('bia', bia.incoming[0].id);
    expect((await service.overview('ana')).friends.map((f) => f.name)).toEqual(['Bia']);
    expect(await service.friendIds('bia')).toEqual(['ana']);
    expect(notified).toEqual([
      ['ana', 'bia'],
      ['ana', 'bia'],
    ]);
  });

  it('rejects unknown codes, your own code and duplicates', async () => {
    const { service } = setup();
    await expectAppError(service.sendRequest('ana', '999999'), 404);
    await expectAppError(service.sendRequest('ana', '111111'), 400);
    await service.sendRequest('ana', '222222');
    await expectAppError(service.sendRequest('ana', '222222'), 409);
  });

  it('accepts right away when both players ask each other', async () => {
    const { service } = setup();
    await service.sendRequest('ana', '222222');
    expect(await service.sendRequest('bia', '111111')).toBe('accepted');
    expect((await service.overview('ana')).friends).toHaveLength(1);
    await expectAppError(service.sendRequest('ana', '222222'), 409);
  });

  it('only the addressee accepts, and strangers cannot touch a request', async () => {
    const { service } = setup();
    await service.sendRequest('ana', '222222');
    const requestId = (await service.overview('ana')).outgoing[0].id;
    await expectAppError(service.acceptRequest('ana', requestId), 404);
    await expectAppError(service.removeRequest('caio', requestId), 404);
    await service.removeRequest('ana', requestId);
    expect((await service.overview('bia')).incoming).toHaveLength(0);
  });

  it('removes a friend for both players', async () => {
    const { service } = setup();
    await service.sendRequest('ana', '222222');
    await service.sendRequest('bia', '111111');
    await service.removeFriend('bia', 'ana');
    expect((await service.overview('ana')).friends).toHaveLength(0);
    await expectAppError(service.removeFriend('bia', 'ana'), 404);
  });
});
