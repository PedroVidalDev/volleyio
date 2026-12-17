import { Router } from 'express';
import { container } from 'tsyringe';

import { validateData } from '../../middlewares/validationMiddleware.js';
import { AuthController } from '../controllers/auth.controller.js';
import { guestLoginDto } from '../dtos/guestLogin.dto.js';
import { loginDto } from '../dtos/login.dto.js';
import { passwordForgotDto } from '../dtos/passwordForgot.dto.js';
import { passwordResetDto } from '../dtos/passwordReset.dto.js';

const controller = container.resolve(AuthController);

export const authRouter = Router();
authRouter.post('/login', validateData(loginDto), controller.login);
authRouter.post('/guest', validateData(guestLoginDto), controller.loginAsGuest);
authRouter.post('/password/forgot', validateData(passwordForgotDto), controller.forgotPassword);
authRouter.post('/password/reset', validateData(passwordResetDto), controller.resetPassword);
