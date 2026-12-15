import './container.js';

import { Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { ROOM_NAME, SOCIAL_ROOM_NAME } from '@volleyio/shared';
import cors from 'cors';
import express from 'express';

import { authRouter } from './auth/routers/auth.router.js';
import { SocialRoom } from './colyseus/rooms/SocialRoom.js';
import { VolleyRoom } from './colyseus/rooms/VolleyRoom.js';
import { env } from './config/env.js';
import { friendRouter } from './friend/routers/friend.router.js';
import { userRouter } from './user/routers/user.router.js';

const server = new Server({
  transport: new WebSocketTransport(),
  greet: false,
  express: (app) => {
    app.use(cors({ origin: env.clientOrigin }));
    app.use(express.json());
    app.get('/health', (_req, res) => {
      res.json({ status: 'ok' });
    });
    app.use('/auth', authRouter);
    app.use('/users', userRouter);
    app.use('/friends', friendRouter);
  },
});

server.define(ROOM_NAME, VolleyRoom).filterBy(['mode']);
server.define(SOCIAL_ROOM_NAME, SocialRoom);

await server.listen(env.port);
console.log(`VolleyIO server listening on http://localhost:${env.port}`);
