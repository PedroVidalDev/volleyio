import type { UserDto } from '../dtos/user.dto.js';

interface UserModel {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
}

export class UserEntity {
  private constructor(
    readonly id: string,
    readonly name: string,
    readonly email: string,
    readonly passwordHash: string,
    readonly createdAt: Date,
  ) {}

  static fromModel(model: UserModel): UserEntity {
    return new UserEntity(model.id, model.name, model.email, model.passwordHash, model.createdAt);
  }

  /** Safe public shape: the password hash never leaves the backend. */
  toDto(): UserDto {
    return { id: this.id, name: this.name, email: this.email, createdAt: this.createdAt.toISOString() };
  }
}
