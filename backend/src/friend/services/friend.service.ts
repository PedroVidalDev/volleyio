import { inject, injectable } from 'tsyringe';

import { AppError } from '../../errors/AppError.js';
import { UserRepository } from '../../user/repositories/user.repository.js';
import type { FriendRequestResult, FriendsOverviewDto } from '../dtos/friends.dto.js';
import { FriendEvents } from '../events/friendEvents.js';
import { FriendshipRepository } from '../repositories/friendship.repository.js';

/** Friend requests by 6-digit code, accepting, declining and removing friends. */
@injectable()
export class FriendService {
  constructor(
    @inject(FriendshipRepository) private readonly friendships: FriendshipRepository,
    @inject(UserRepository) private readonly users: UserRepository,
    @inject(FriendEvents) private readonly events: FriendEvents,
  ) {}

  async overview(userId: string): Promise<FriendsOverviewDto> {
    const rows = await this.friendships.listForUser(userId);
    return {
      friends: rows
        .filter((row) => row.isAccepted)
        .map((row) => row.other(userId))
        .sort((a, b) => a.name.localeCompare(b.name)),
      incoming: rows
        .filter((row) => !row.isAccepted && row.addressee.id === userId)
        .map((row) => row.toRequestView(userId)),
      outgoing: rows
        .filter((row) => !row.isAccepted && row.requester.id === userId)
        .map((row) => row.toRequestView(userId)),
    };
  }

  async friendIds(userId: string): Promise<string[]> {
    const rows = await this.friendships.listForUser(userId);
    return rows.filter((row) => row.isAccepted).map((row) => row.other(userId).id);
  }

  /** Sends a request, or accepts right away when the other player had already asked us. */
  async sendRequest(userId: string, code: string): Promise<FriendRequestResult> {
    const target = await this.users.findByFriendCode(code);
    if (!target) throw new AppError(404, 'Nenhum jogador com esse código.');
    if (target.id === userId) throw new AppError(400, 'Esse é o seu próprio código.');

    const existing = await this.friendships.findBetween(userId, target.id);
    if (existing?.isAccepted) throw new AppError(409, `Você e ${target.name} já são amigos.`);
    if (existing && existing.requester.id === userId) throw new AppError(409, 'Pedido já enviado. Aguarde a resposta.');
    if (existing) {
      await this.friendships.accept(existing.id);
      this.events.emitChanged([userId, target.id]);
      return 'accepted';
    }
    await this.friendships.create(userId, target.id);
    this.events.emitChanged([userId, target.id]);
    return 'sent';
  }

  async acceptRequest(userId: string, requestId: string): Promise<void> {
    const request = await this.friendships.findById(requestId);
    if (!request || request.isAccepted || request.addressee.id !== userId) {
      throw new AppError(404, 'Pedido de amizade não encontrado.');
    }
    await this.friendships.accept(request.id);
    this.events.emitChanged([request.requester.id, userId]);
  }

  /** The addressee declines, or the requester cancels. */
  async removeRequest(userId: string, requestId: string): Promise<void> {
    const request = await this.friendships.findById(requestId);
    if (!request || request.isAccepted || !request.involves(userId)) {
      throw new AppError(404, 'Pedido de amizade não encontrado.');
    }
    await this.friendships.delete(request.id);
    this.events.emitChanged([request.requester.id, request.addressee.id]);
  }

  async removeFriend(userId: string, friendId: string): Promise<void> {
    const friendship = await this.friendships.findBetween(userId, friendId);
    if (!friendship?.isAccepted) throw new AppError(404, 'Amigo não encontrado.');
    await this.friendships.delete(friendship.id);
    this.events.emitChanged([userId, friendId]);
  }
}
