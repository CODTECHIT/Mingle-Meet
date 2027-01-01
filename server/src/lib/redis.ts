import { Redis } from 'ioredis';
import { env } from '../config/env.js';

export const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 1,
  connectTimeout: 1500,
  enableOfflineQueue: false,
  lazyConnect: true,
});

let redisErrorLogged = false;
redis.on('error', (err: Error) => {
  if (!redisErrorLogged) {
    console.warn('[Redis] unavailable, using in-memory fallback:', err.message);
    redisErrorLogged = true;
  }
});

const memoryStore = new Map<string, { value: string; expiresAt: number }>();

export async function kvSet(key: string, value: string, ttlSeconds: number): Promise<void> {
  try {
    if (redis.status === 'ready') {
      await redis.set(key, value, 'EX', ttlSeconds);
      return;
    }
  } catch {
    // fallback to memoryStore
  }
  memoryStore.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
}

export async function kvGet(key: string): Promise<string | null> {
  try {
    if (redis.status === 'ready') {
      return await redis.get(key);
    }
  } catch {
    // fallback to memoryStore
  }
  const entry = memoryStore.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryStore.delete(key);
    return null;
  }
  return entry.value;
}

export async function kvDel(key: string): Promise<void> {
  try {
    if (redis.status === 'ready') {
      await redis.del(key);
    }
  } catch {
    // ignore
  }
  memoryStore.delete(key);
}
