import type { Server as HttpServer } from 'node:http';
import { createAdapter } from '@socket.io/redis-adapter';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { redis } from '../lib/redis.js';
import type { AccessPayload } from '../middleware/auth.js';

let ioInstance: Server | null = null;

export function getIO(): Server | null {
  return ioInstance;
}

export async function initRealtime(httpServer: HttpServer): Promise<Server> {
  const io = new Server(httpServer, {
    cors: {
      origin: env.corsOriginsList,
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  try {
    const pubClient = redis.duplicate();
    const subClient = redis.duplicate();
    await Promise.all([pubClient.connect(), subClient.connect()]);
    io.adapter(createAdapter(pubClient, subClient));
  } catch (err) {
    console.warn('[Socket.IO] Redis adapter fallback to memory:', (err as Error).message);
  }

  io.use((socket, next) => {
    const token = String(socket.handshake.auth?.token || '');
    if (!token) {
      next(new Error('Unauthorized'));
      return;
    }
    try {
      const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessPayload;
      socket.data.auth = payload;
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const auth = socket.data.auth as AccessPayload;
    socket.join(`user:${auth.sub}`);

    socket.on('live:join', (sessionId: string) => {
      if (sessionId) socket.join(`live:${sessionId}`);
    });

    socket.on('live:leave', (sessionId: string) => {
      if (sessionId) socket.leave(`live:${sessionId}`);
    });

    socket.on('call:signal', (payload: { toUserId: string; signal: unknown }) => {
      if (payload?.toUserId) {
        io.to(`user:${payload.toUserId}`).emit('call:signal', {
          fromUserId: auth.sub,
          signal: payload.signal,
        });
      }
    });
  });

  ioInstance = io;
  return io;
}
