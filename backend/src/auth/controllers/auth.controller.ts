import type { Request, Response } from 'express';
import { inject, injectable } from 'tsyringe';

import { sendError } from '../../errors/sendError.js';
import type { GuestLoginDto } from '../dtos/guestLogin.dto.js';
import type { LoginDto } from '../dtos/login.dto.js';
import type { PasswordForgotDto } from '../dtos/passwordForgot.dto.js';
import type { PasswordResetDto } from '../dtos/passwordReset.dto.js';
import { AuthService } from '../services/auth.service.js';
import { PasswordResetService } from '../services/passwordReset.service.js';

@injectable()
export class AuthController {
  constructor(
    @inject(AuthService) private readonly auth: AuthService,
    @inject(PasswordResetService) private readonly passwordReset: PasswordResetService,
  ) {}

  login = async (req: Request, res: Response): Promise<void> => {
    try {
      res.json(await this.auth.login(req.body as LoginDto));
    } catch (error) {
      sendError(res, error);
    }
  };

  loginAsGuest = async (req: Request, res: Response): Promise<void> => {
    try {
      res.json(await this.auth.loginAsGuest(req.body as GuestLoginDto));
    } catch (error) {
      sendError(res, error);
    }
  };

  /** Answers right away with the same message for every e-mail (no account enumeration, no timing hint). */
  forgotPassword = (req: Request, res: Response): void => {
    const { email } = req.body as PasswordForgotDto;
    this.passwordReset
      .requestReset(email)
      .catch((error: unknown) => console.error('[auth] recovery e-mail failed', error));
    res
      .status(202)
      .json({ message: 'Se existir uma conta com esse e-mail, enviamos um link para criar uma nova senha.' });
  };

  resetPassword = async (req: Request, res: Response): Promise<void> => {
    try {
      const { token, password } = req.body as PasswordResetDto;
      await this.passwordReset.resetPassword(token, password);
      res.json({ message: 'Senha alterada. Entre com a nova senha.' });
    } catch (error) {
      sendError(res, error);
    }
  };
}
