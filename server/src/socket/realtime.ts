import type { Server as HttpServer } from 'node:http';
import { createAdapter } from '@socket.io/redis-adapter';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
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

    const emitLiveViewerCount = async (sessionId: string) => {
      try {
        const roomSockets = await io.in(`live:${sessionId}`).fetchSockets();
        const viewerIds = new Set(
          roomSockets
            .filter((s) => s.data.isLiveHostFor !== sessionId)
            .map((s) => (s.data.auth as AccessPayload | undefined)?.sub)
            .filter((id): id is string => Boolean(id))
        );
        const viewersCount = viewerIds.size;
        await prisma.liveSession.updateMany({
          where: { id: sessionId },
          data: { viewersCount },
        });
        io.to(`live:${sessionId}`).emit('live:stats', { sessionId, viewersCount });
      } catch {
        // ignore transient room count error
      }
    };

    socket.on('live:join', async (sessionId: string, opts?: { isHost?: boolean }) => {
      if (!sessionId) return;
      await socket.join(`live:${sessionId}`);
      if (opts?.isHost) {
        socket.data.isLiveHostFor = sessionId;
      }
      const joined: Set<string> = socket.data.liveSessions ?? new Set<string>();
      joined.add(sessionId);
      socket.data.liveSessions = joined;
      await emitLiveViewerCount(sessionId);
    });

    socket.on('live:leave', async (sessionId: string) => {
      if (!sessionId) return;
      await socket.leave(`live:${sessionId}`);
      const joined: Set<string> | undefined = socket.data.liveSessions;
      joined?.delete(sessionId);
      if (socket.data.isLiveHostFor === sessionId) {
        socket.data.isLiveHostFor = undefined;
      }
      await emitLiveViewerCount(sessionId);
    });

    socket.on('live:viewer-join', (payload: { sessionId: string }) => {
      if (payload?.sessionId) {
        io.to(`live:${payload.sessionId}`).emit('live:viewer-join', {
          sessionId: payload.sessionId,
          viewerUserId: auth.sub,
        });
      }
    });

    socket.on('live:signal', (payload: { sessionId: string; toUserId: string; signal: unknown }) => {
      if (payload?.sessionId && payload?.toUserId) {
        io.to(`user:${payload.toUserId}`).emit('live:signal', {
          sessionId: payload.sessionId,
          fromUserId: auth.sub,
          signal: payload.signal,
        });
      }
    });

    socket.on('live:heart', (payload: { sessionId: string }) => {
      if (payload?.sessionId) {
        io.to(`live:${payload.sessionId}`).emit('live:heart', {
          sessionId: payload.sessionId,
          userId: auth.sub,
        });
      }
    });

    socket.on('disconnect', () => {
      const joined: Set<string> | undefined = socket.data.liveSessions;
      if (joined && joined.size > 0) {
        for (const sid of joined) {
          void emitLiveViewerCount(sid);
        }
      }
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

    socket.on('group:join', async (roomId: string) => {
      if (!roomId) return;
      await socket.join(`group:${roomId}`);
      io.to(`group:${roomId}`).emit('group:peer-join', {
        roomId,
        userId: auth.sub,
      });
    });

    socket.on('group:leave', async (roomId: string) => {
      if (!roomId) return;
      await socket.leave(`group:${roomId}`);
      io.to(`group:${roomId}`).emit('group:peer-leave', {
        roomId,
        userId: auth.sub,
      });
    });

    socket.on('group:signal', (payload: { roomId: string; toUserId: string; signal: unknown }) => {
      if (payload?.roomId && payload?.toUserId) {
        io.to(`user:${payload.toUserId}`).emit('group:signal', {
          roomId: payload.roomId,
          fromUserId: auth.sub,
          signal: payload.signal,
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
