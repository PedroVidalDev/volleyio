import { randomUUID } from 'node:crypto';

import bcrypt from 'bcrypt';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { inject, injectable } from 'tsyringe';
import type { z } from 'zod';

import { env } from '../../config/env.js';
import { AppError } from '../../errors/AppError.js';
import type { UserEntity } from '../../user/entities/user.entity.js';
import { UserRepository } from '../../user/repositories/user.repository.js';
import {
  authTokenPayloadDto,
  guestTokenPayloadDto,
  type AuthTokenPayload,
  type GuestTokenPayload,
} from '../dtos/authToken.dto.js';
import type { GuestDto } from '../dtos/guest.dto.js';
import type { GuestLoginDto } from '../dtos/guestLogin.dto.js';
import type { LoginDto } from '../dtos/login.dto.js';
import type { PlayerIdentity } from '../types.js';

/** A guest keeps the name for a day; after that they pick one again. */
const GUEST_SESSION_EXPIRES_IN = '1d';
const GUEST_ID_PREFIX = 'guest-';

export interface AuthSession {
  token: string;
  user: ReturnType<UserEntity['toDto']>;
}

export interface GuestSession {
  token: string;
  guest: GuestDto;
}

/** Login, guest sessions and JWT issuing/verification (also used to authenticate Colyseus joins). */
@injectable()
export class AuthService {
  constructor(@inject(UserRepository) private readonly users: UserRepository) {}

  async login(data: LoginDto): Promise<AuthSession> {
    const user = await this.users.findByEmail(data.email);
    const valid = user ? await bcrypt.compare(data.password, user.passwordHash) : false;
    if (!user || !valid) throw new AppError(401, 'E-mail ou senha incorretos.');
    return this.createSession(user);
  }

  /**
   * Plays without an account: nothing is stored, the token alone carries a new id and the name.
   * An account's name stays with its owner, so a guest cannot pass for them.
   */
  async loginAsGuest({ name }: GuestLoginDto): Promise<GuestSession> {
    if (await this.users.findByName(name)) {
      throw new AppError(409, 'Esse nome é de uma conta. Escolha outro ou entre na sua conta.');
    }
    const payload: GuestTokenPayload = { sub: `${GUEST_ID_PREFIX}${randomUUID()}`, name, guest: true };
    const token = jwt.sign(payload, env.jwtSecret, { expiresIn: GUEST_SESSION_EXPIRES_IN });
    return { token, guest: { id: payload.sub, name } };
  }

  createSession(user: UserEntity): AuthSession {
    const payload: AuthTokenPayload = { sub: user.id, name: user.name, email: user.email, ver: user.sessionVersion };
    const options: SignOptions = { expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'] };
    return { token: jwt.sign(payload, env.jwtSecret, options), user: user.toDto() };
  }

  /**
   * Claims of a valid account token whose user still exists and has not changed password since it
   * was issued (otherwise undefined, guest tokens included). The name comes from the database, so
   * renames apply at once.
   */
  async verifySession(token: string): Promise<AuthTokenPayload | undefined> {
    const payload = this.verifyToken(token, authTokenPayloadDto);
    if (!payload) return undefined;
    const user = await this.users.findById(payload.sub);
    if (!user || user.sessionVersion !== payload.ver) return undefined;
    return { ...payload, name: user.name, email: user.email };
  }

  /** The account or guest behind a game connection, or undefined when the token is not valid. */
  async verifyPlayer(token: string): Promise<PlayerIdentity | undefined> {
    const account = await this.verifySession(token);
    if (account) return { id: account.sub, name: account.name, guest: false };
    const guest = this.verifyToken(token, guestTokenPayloadDto);
    return guest ? { id: guest.sub, name: guest.name, guest: true } : undefined;
  }

  private verifyToken<T>(token: string, schema: z.ZodType<T>): T | undefined {
    try {
      const parsed = schema.safeParse(jwt.verify(token, env.jwtSecret));
      return parsed.success ? parsed.data : undefined;
    } catch {
      return undefined;
    }
  }
}
