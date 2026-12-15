import type { Request, Response } from 'express';
import { inject, injectable } from 'tsyringe';

import { sendError } from '../../errors/sendError.js';
import { requireUserId } from '../../middlewares/authMiddleware.js';
import type { FriendRequestDto } from '../dtos/friendRequest.dto.js';
import { FriendService } from '../services/friend.service.js';

@injectable()
export class FriendController {
  constructor(@inject(FriendService) private readonly friends: FriendService) {}

  list = async (req: Request, res: Response): Promise<void> => {
    try {
      res.json(await this.friends.overview(requireUserId(req)));
    } catch (error) {
      sendError(res, error);
    }
  };

  sendRequest = async (req: Request, res: Response): Promise<void> => {
    try {
      const { code } = req.body as FriendRequestDto;
      const result = await this.friends.sendRequest(requireUserId(req), code);
      res.status(result === 'sent' ? 201 : 200).json({ result });
    } catch (error) {
      sendError(res, error);
    }
  };

  acceptRequest = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    try {
      await this.friends.acceptRequest(requireUserId(req), req.params.id);
      res.status(204).end();
    } catch (error) {
      sendError(res, error);
    }
  };

  removeRequest = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    try {
      await this.friends.removeRequest(requireUserId(req), req.params.id);
      res.status(204).end();
    } catch (error) {
      sendError(res, error);
    }
  };

  removeFriend = async (req: Request<{ friendId: string }>, res: Response): Promise<void> => {
    try {
      await this.friends.removeFriend(requireUserId(req), req.params.friendId);
      res.status(204).end();
    } catch (error) {
      sendError(res, error);
    }
  };
}
