import type { FriendDto, FriendRequestViewDto } from '../dtos/friends.dto.js';

export const FriendshipStatus = { Pending: 'PENDING', Accepted: 'ACCEPTED' } as const;
export type FriendshipStatus = (typeof FriendshipStatus)[keyof typeof FriendshipStatus];

interface PublicUserModel {
  id: string;
  name: string;
  friendCode: string;
  rankPoints: number;
}

interface FriendshipModel {
  id: string;
  requesterId: string;
  addresseeId: string;
  status: string;
  createdAt: Date;
  requester: PublicUserModel;
  addressee: PublicUserModel;
}

export class FriendshipEntity {
  private constructor(
    readonly id: string,
    readonly requester: FriendDto,
    readonly addressee: FriendDto,
    readonly status: FriendshipStatus,
    readonly createdAt: Date,
  ) {}

  static fromModel(model: FriendshipModel): FriendshipEntity {
    const pick = ({ id, name, friendCode, rankPoints }: PublicUserModel): FriendDto => ({
      id,
      name,
      friendCode,
      rankPoints,
    });
    const status = model.status === FriendshipStatus.Accepted ? FriendshipStatus.Accepted : FriendshipStatus.Pending;
    return new FriendshipEntity(model.id, pick(model.requester), pick(model.addressee), status, model.createdAt);
  }

  get isAccepted(): boolean {
    return this.status === FriendshipStatus.Accepted;
  }

  involves(userId: string): boolean {
    return this.requester.id === userId || this.addressee.id === userId;
  }

  /** The other player, from the point of view of `userId`. */
  other(userId: string): FriendDto {
    return this.requester.id === userId ? this.addressee : this.requester;
  }

  toRequestView(viewerId: string): FriendRequestViewDto {
    return { id: this.id, user: this.other(viewerId), createdAt: this.createdAt.toISOString() };
  }
}
