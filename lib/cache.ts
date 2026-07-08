/**
 * Simple cache abstraction: uses Redis when REDIS_URL is set, otherwise in-memory.
 * Exposes `cacheGet(key)` and `cacheSet(key, value, ttlSeconds)`.
 */
import Redis from 'ioredis';

const REDIS_URL = process.env.REDIS_URL || '';
let redis: Redis | null = null;
if (REDIS_URL) redis = new Redis(REDIS_URL);

const mem = new Map<string, { ts: number; v: string; ttl: number }>();

export async function cacheGet(key: string): Promise<string | null> {
  if (redis) {
    const v = await redis.get(key);
    return v;
  }
  const rec = mem.get(key);
  if (!rec) return null;
  if (Date.now() - rec.ts > rec.ttl * 1000) {
    mem.delete(key);
    return null;
  }
  return rec.v;
}

export async function cacheSet(key: string, value: string, ttlSeconds = 60): Promise<void> {
  if (redis) {
    await redis.set(key, value, 'EX', ttlSeconds);
    return;
  }
  mem.set(key, { ts: Date.now(), v: value, ttl: ttlSeconds });
}
