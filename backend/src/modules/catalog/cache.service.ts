import { createClient, type RedisClientType } from 'redis';
import { env } from '@/config/env.js';
import { logger } from '@/config/logger.js';

interface CacheEntry {
  value: string;
  expiresAt: number;
}

const memoryStore = new Map<string, CacheEntry>();

let redisClient: RedisClientType | null = null;
let redisReady = false;
let redisDisabled = false;

async function getRedisClient(): Promise<RedisClientType | null> {
  if (!env.REDIS_URL || redisDisabled) return null;

  if (!redisClient) {
    redisClient = createClient({ url: env.REDIS_URL });
    redisClient.on('error', (error) => {
      logger.error({ err: error }, 'Redis connection error — falling back to memory cache');
    });

    try {
      await redisClient.connect();
      redisReady = true;
      logger.info('Redis cache connected');
    } catch (error) {
      logger.error({ err: error }, 'Redis unavailable — using in-memory cache');
      redisDisabled = true;
      redisClient = null;
      return null;
    }
  }

  return redisReady ? redisClient : null;
}

export class CacheService {
  static async get(key: string): Promise<string | null> {
    const redis = await getRedisClient();
    if (redis) {
      return redis.get(key);
    }

    const entry = memoryStore.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      memoryStore.delete(key);
      return null;
    }
    return entry.value;
  }

  static async set(key: string, value: string, ttlSeconds: number): Promise<void> {
    const redis = await getRedisClient();
    if (redis) {
      await redis.set(key, value, { EX: ttlSeconds });
      return;
    }

    memoryStore.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  static async del(...keys: string[]): Promise<void> {
    if (keys.length === 0) return;

    const redis = await getRedisClient();
    if (redis) {
      await redis.del(keys);
    }

    for (const key of keys) {
      memoryStore.delete(key);
    }
  }
}

export const CATALOG_CACHE_KEY = 'catalog:published-products';
