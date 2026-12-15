interface PasswordResetTokenModel {
  id: string;
  userId: string;
  expiresAt: Date;
  usedAt: Date | null;
  createdAt: Date;
}

export class PasswordResetTokenEntity {
  private constructor(
    readonly id: string,
    readonly userId: string,
    readonly expiresAt: Date,
    readonly usedAt: Date | null,
    readonly createdAt: Date,
  ) {}

  static fromModel(model: PasswordResetTokenModel): PasswordResetTokenEntity {
    return new PasswordResetTokenEntity(model.id, model.userId, model.expiresAt, model.usedAt, model.createdAt);
  }

  isUsable(now: Date): boolean {
    return this.usedAt === null && this.expiresAt > now;
  }
}
