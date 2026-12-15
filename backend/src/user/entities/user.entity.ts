import type { UserDto } from '../dtos/user.dto.js';

interface UserModel {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  friendCode: string;
  sessionVersion: number;
  createdAt: Date;
}

export class UserEntity {
  private constructor(
    readonly id: string,
    readonly name: string,
    readonly email: string,
    readonly passwordHash: string,
    readonly friendCode: string,
    readonly sessionVersion: number,
    readonly createdAt: Date,
  ) {}

  static fromModel(model: UserModel): UserEntity {
    return new UserEntity(
      model.id,
      model.name,
      model.email,
      model.passwordHash,
      model.friendCode,
      model.sessionVersion,
      model.createdAt,
    );
  }

  /** Safe public shape: the password hash never leaves the backend. */
  toDto(): UserDto {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      friendCode: this.friendCode,
      createdAt: this.createdAt.toISOString(),
    };
  }
}
