import { Router } from 'express';
import { container } from 'tsyringe';

import { authenticateToken } from '../../middlewares/authMiddleware.js';
import { validateData } from '../../middlewares/validationMiddleware.js';
import { FriendController } from '../controllers/friend.controller.js';
import { friendRequestDto } from '../dtos/friendRequest.dto.js';

const controller = container.resolve(FriendController);

export const friendRouter = Router();
friendRouter.use(authenticateToken);
friendRouter.get('/', controller.list);
friendRouter.post('/requests', validateData(friendRequestDto), controller.sendRequest);
friendRouter.post('/requests/:id/accept', controller.acceptRequest);
friendRouter.delete('/requests/:id', controller.removeRequest);
friendRouter.delete('/:friendId', controller.removeFriend);
