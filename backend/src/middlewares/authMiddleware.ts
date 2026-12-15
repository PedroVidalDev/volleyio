import type { NextFunction, Request, Response } from 'express';
import { container } from 'tsyringe';

import { AuthService } from '../auth/services/auth.service.js';

/** Requires a valid `Authorization: Bearer <jwt>` header and exposes its payload as req.user. */
export function authenticateToken(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : undefined;
  const payload = token ? container.resolve(AuthService).verifyToken(token) : undefined;
  if (!payload) {
    res.status(401).json({ message: 'Sessão inválida ou expirada.' });
    return;
  }
  req.user = payload;
  next();
}
