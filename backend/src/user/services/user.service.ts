import { randomInt } from 'node:crypto';

import bcrypt from 'bcrypt';
import { inject, injectable } from 'tsyringe';

import { AuthService, type AuthSession } from '../../auth/services/auth.service.js';
import { AppError } from '../../errors/AppError.js';
import type { UserDto } from '../dtos/user.dto.js';
import type { UserCreateDto } from '../dtos/userCreate.dto.js';
import type { UserUpdateDto } from '../dtos/userUpdate.dto.js';
import type { UserEntity } from '../entities/user.entity.js';
import { UserRepository } from '../repositories/user.repository.js';

const BCRYPT_COST = 10;
const FRIEND_CODE_DIGITS = 6;
const FRIEND_CODE_ATTEMPTS = 20;

/** Registration and profile rules: unique nickname/e-mail, hashed passwords, fresh session tokens. */
@injectable()
export class UserService {
  constructor(
    @inject(UserRepository) private readonly users: UserRepository,
    @inject(AuthService) private readonly auth: AuthService,
  ) {}

  async register(data: UserCreateDto): Promise<AuthSession> {
    await this.assertAvailable(data.name, data.email);
    const passwordHash = await bcrypt.hash(data.password, BCRYPT_COST);
    const friendCode = await this.generateFriendCode();
    const user = await this.users.create({ name: data.name, email: data.email, passwordHash, friendCode });
    return this.auth.createSession(user);
  }

  async getProfile(userId: string): Promise<UserDto> {
    return (await this.requireUser(userId)).toDto();
  }

  /**
   * Applies the edit and returns a new token, since the token carries name and e-mail. A new
   * password also ends every other session (their tokens carry the old session version).
   */
  async updateProfile(userId: string, data: UserUpdateDto): Promise<AuthSession> {
    const user = await this.requireUser(userId);
    const changesEmail = data.email !== undefined && data.email !== user.email;
    if (changesEmail || data.password !== undefined) {
      const valid = data.currentPassword ? await bcrypt.compare(data.currentPassword, user.passwordHash) : false;
      if (!valid) throw new AppError(403, 'Senha atual incorreta.');
    }
    await this.assertAvailable(
      data.name !== undefined && data.name !== user.name ? data.name : undefined,
      changesEmail ? data.email : undefined,
    );
    const updated = await this.users.update(user.id, {
      name: data.name,
      email: data.email,
      passwordHash: data.password ? await bcrypt.hash(data.password, BCRYPT_COST) : undefined,
      endOtherSessions: data.password !== undefined,
    });
    return this.auth.createSession(updated);
  }

  /** Account recovery: new password, and every existing session ends. */
  async setPassword(userId: string, password: string): Promise<void> {
    await this.requireUser(userId);
    await this.users.update(userId, {
      passwordHash: await bcrypt.hash(password, BCRYPT_COST),
      endOtherSessions: true,
    });
  }

  private async requireUser(userId: string): Promise<UserEntity> {
    const user = await this.users.findById(userId);
    if (!user) throw new AppError(404, 'Usuário não encontrado.');
    return user;
  }

  private async assertAvailable(name?: string, email?: string): Promise<void> {
    if (name && (await this.users.findByName(name))) throw new AppError(409, 'Esse nome já está em uso.');
    if (email && (await this.users.findByEmail(email))) throw new AppError(409, 'Esse e-mail já está cadastrado.');
  }

  /** Random unused 6-digit code (one million codes: a few retries are plenty). */
  private async generateFriendCode(): Promise<string> {
    for (let attempt = 0; attempt < FRIEND_CODE_ATTEMPTS; attempt++) {
      const code = randomInt(0, 10 ** FRIEND_CODE_DIGITS)
        .toString()
        .padStart(FRIEND_CODE_DIGITS, '0');
      if (!(await this.users.findByFriendCode(code))) return code;
    }
    throw new Error('Could not generate a unique friend code.');
  }
}
