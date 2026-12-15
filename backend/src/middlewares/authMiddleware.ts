import type { NextFunction, Request, Response } from 'express';
import { container } from 'tsyringe';

import { AuthService } from '../auth/services/auth.service.js';
import { AppError } from '../errors/AppError.js';

/** Requires a valid `Authorization: Bearer <jwt>` header and exposes its payload as req.user. */
export async function authenticateToken(req: Request, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : undefined;
  const payload = token ? await container.resolve(AuthService).verifySession(token) : undefined;
  if (!payload) {
    res.status(401).json({ message: 'Sessão inválida ou expirada.' });
    return;
  }
  req.user = payload;
  next();
}

/** The authenticated user's id: always from the verified token, never from the request body. */
export function requireUserId(req: Request): string {
  const id = req.user?.sub;
  if (!id) throw new AppError(401, 'Sessão inválida ou expirada.');
  return id;
}
