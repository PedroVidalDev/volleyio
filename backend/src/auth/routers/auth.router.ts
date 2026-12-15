import { Router } from 'express';
import { container } from 'tsyringe';

import { validateData } from '../../middlewares/validationMiddleware.js';
import { AuthController } from '../controllers/auth.controller.js';
import { loginDto } from '../dtos/login.dto.js';

const controller = container.resolve(AuthController);

export const authRouter = Router();
authRouter.post('/login', validateData(loginDto), controller.login);
