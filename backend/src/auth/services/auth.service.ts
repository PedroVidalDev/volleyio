import bcrypt from 'bcrypt';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { inject, injectable } from 'tsyringe';

import { env } from '../../config/env.js';
import { AppError } from '../../errors/AppError.js';
import type { UserEntity } from '../../user/entities/user.entity.js';
import { UserRepository } from '../../user/repositories/user.repository.js';
import { authTokenPayloadDto, type AuthTokenPayload } from '../dtos/authToken.dto.js';
import type { LoginDto } from '../dtos/login.dto.js';

export interface AuthSession {
  token: string;
  user: ReturnType<UserEntity['toDto']>;
}

/** Login and JWT issuing/verification (also used to authenticate Colyseus joins). */
@injectable()
export class AuthService {
  constructor(@inject(UserRepository) private readonly users: UserRepository) {}

  async login(data: LoginDto): Promise<AuthSession> {
    const user = await this.users.findByEmail(data.email);
    const valid = user ? await bcrypt.compare(data.password, user.passwordHash) : false;
    if (!user || !valid) throw new AppError(401, 'E-mail ou senha incorretos.');
    return this.createSession(user);
  }

  createSession(user: UserEntity): AuthSession {
    const payload: AuthTokenPayload = { sub: user.id, name: user.name, email: user.email, ver: user.sessionVersion };
    const options: SignOptions = { expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'] };
    return { token: jwt.sign(payload, env.jwtSecret, options), user: user.toDto() };
  }

  /**
   * Claims of a valid token whose user still exists and has not changed password since it was
   * issued (otherwise undefined). The name comes from the database, so renames apply at once.
   */
  async verifySession(token: string): Promise<AuthTokenPayload | undefined> {
    const payload = this.verifyToken(token);
    if (!payload) return undefined;
    const user = await this.users.findById(payload.sub);
    if (!user || user.sessionVersion !== payload.ver) return undefined;
    return { ...payload, name: user.name, email: user.email };
  }

  private verifyToken(token: string): AuthTokenPayload | undefined {
    try {
      const parsed = authTokenPayloadDto.safeParse(jwt.verify(token, env.jwtSecret));
      return parsed.success ? parsed.data : undefined;
    } catch {
      return undefined;
    }
  }
}
