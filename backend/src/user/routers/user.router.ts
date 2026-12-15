import { Router } from 'express';
import { container } from 'tsyringe';

import { authenticateToken } from '../../middlewares/authMiddleware.js';
import { validateData } from '../../middlewares/validationMiddleware.js';
import { UserController } from '../controllers/user.controller.js';
import { userCreateDto } from '../dtos/userCreate.dto.js';
import { userUpdateDto } from '../dtos/userUpdate.dto.js';

const controller = container.resolve(UserController);

export const userRouter = Router();
userRouter.post('/', validateData(userCreateDto), controller.register);
userRouter.get('/me', authenticateToken, controller.me);
userRouter.patch('/me', authenticateToken, validateData(userUpdateDto), controller.updateMe);
