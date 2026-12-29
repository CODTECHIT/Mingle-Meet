import http from 'node:http';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';
import { redis } from './lib/redis.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { adminRouter } from './routes/admin.js';
import { appRouter } from './routes/app.js';
import { authRouter } from './routes/auth.js';
import { mediaRouter } from './routes/media.js';
import { initRealtime } from './socket/realtime.js';

async function main() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        const normalized = origin.replace(/\/$/, '');
        if (env.corsOriginsList.includes(normalized)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin not allowed by CORS: ${origin}`));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());
  app.use('/api/v1', apiLimiter);

  app.get('/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({
        ok: true,
        service: 'mingle-api',
        frontendOrigin: env.FRONTEND_URL,
        adminOrigin: env.ADMIN_URL,
        timestamp: new Date().toISOString(),
      });
    } catch {
      res.status(503).json({ ok: false, error: 'Database unavailable' });
    }
  });

  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/media', mediaRouter);
  app.use('/api/v1', appRouter);
  app.use('/api/v1/admin', adminRouter);

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[API Error]', err.message);
    res.status(500).json({ error: env.NODE_ENV === 'production' ? 'Internal server error' : err.message });
  });

  try {
    await redis.connect();
  } catch (err) {
    console.warn('[Redis] initial connect warning:', (err as Error).message);
  }

  const server = http.createServer(app);
  await initRealtime(server);

  server.listen(env.PORT, '0.0.0.0', () => {
    console.log(`Mingle API listening on port ${env.PORT} (CORS: ${env.corsOriginsList.join(', ')})`);
  });
}

main().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
