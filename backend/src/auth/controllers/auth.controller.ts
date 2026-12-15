import type { Request, Response } from 'express';
import { inject, injectable } from 'tsyringe';

import { sendError } from '../../errors/sendError.js';
import type { LoginDto } from '../dtos/login.dto.js';
import { AuthService } from '../services/auth.service.js';

@injectable()
export class AuthController {
  constructor(@inject(AuthService) private readonly auth: AuthService) {}

  login = async (req: Request, res: Response): Promise<void> => {
    try {
      res.json(await this.auth.login(req.body as LoginDto));
    } catch (error) {
      sendError(res, error);
    }
  };
}
