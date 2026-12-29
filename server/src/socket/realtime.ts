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

    socket.on('chat:join', (conversationId: string) => {
      if (conversationId) socket.join(`chat:${conversationId}`);
    });

    socket.on('chat:typing', (payload: { conversationId: string; isTyping: boolean }) => {
      if (payload?.conversationId) {
        socket.to(`chat:${payload.conversationId}`).emit('chat:typing', {
          conversationId: payload.conversationId,
          userId: auth.sub,
          isTyping: Boolean(payload.isTyping),
        });
      }
    });

    socket.on('live:moderate', (payload: { sessionId: string; targetUserId: string; action: 'mute' | 'kick' | 'block' }) => {
      if (payload?.sessionId && payload?.targetUserId) {
        io.to(`live:${payload.sessionId}`).emit('live:moderated', {
          sessionId: payload.sessionId,
          targetUserId: payload.targetUserId,
          action: payload.action,
          byUserId: auth.sub,
        });
      }
    });

    socket.on('group:moderate', (payload: { roomId: string; targetUserId: string; action: 'approve_speaker' | 'mute' | 'remove' }) => {
      if (payload?.roomId && payload?.targetUserId) {
        io.emit('group:moderated', {
          roomId: payload.roomId,
          targetUserId: payload.targetUserId,
          action: payload.action,
          byUserId: auth.sub,
        });
      }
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
