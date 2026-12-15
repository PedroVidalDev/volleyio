import type { Request, Response } from 'express';
import { inject, injectable } from 'tsyringe';

import { AppError } from '../../errors/AppError.js';
import { sendError } from '../../errors/sendError.js';
import type { UserCreateDto } from '../dtos/userCreate.dto.js';
import type { UserUpdateDto } from '../dtos/userUpdate.dto.js';
import { UserService } from '../services/user.service.js';

/** The user id always comes from the verified token (req.user.sub), never from the request body. */
function authenticatedId(req: Request): string {
  const id = req.user?.sub;
  if (!id) throw new AppError(401, 'Sessão inválida ou expirada.');
  return id;
}

@injectable()
export class UserController {
  constructor(@inject(UserService) private readonly users: UserService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    try {
      res.status(201).json(await this.users.register(req.body as UserCreateDto));
    } catch (error) {
      sendError(res, error);
    }
  };

  me = async (req: Request, res: Response): Promise<void> => {
    try {
      res.json(await this.users.getProfile(authenticatedId(req)));
    } catch (error) {
      sendError(res, error);
    }
  };

  updateMe = async (req: Request, res: Response): Promise<void> => {
    try {
      res.json(await this.users.updateProfile(authenticatedId(req), req.body as UserUpdateDto));
    } catch (error) {
      sendError(res, error);
    }
  };
}
