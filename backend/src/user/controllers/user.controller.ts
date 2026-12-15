import type { Request, Response } from 'express';
import { inject, injectable } from 'tsyringe';

import { sendError } from '../../errors/sendError.js';
import { requireUserId } from '../../middlewares/authMiddleware.js';
import type { UserCreateDto } from '../dtos/userCreate.dto.js';
import type { UserUpdateDto } from '../dtos/userUpdate.dto.js';
import { UserService } from '../services/user.service.js';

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
      res.json(await this.users.getProfile(requireUserId(req)));
    } catch (error) {
      sendError(res, error);
    }
  };

  updateMe = async (req: Request, res: Response): Promise<void> => {
    try {
      res.json(await this.users.updateProfile(requireUserId(req), req.body as UserUpdateDto));
    } catch (error) {
      sendError(res, error);
    }
  };
}
