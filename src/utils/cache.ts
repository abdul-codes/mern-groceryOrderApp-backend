import redisClient, { ensureRedis } from "./redis";

/** Cache TTLs (seconds). */
export const CACHE_TTL = {
  /** Single restaurant + menu (updated rarely, invalidated on write). */
  restaurant: 300,
  /** Restaurant search results. */
  restaurantSearch: 60,
};

const RESTAURANT_CACHE_PREFIX = "restaurant:";

/**
 * Read a JSON value from Redis.
 * Fails open: returns `null` on a miss, when Redis is unavailable, or on error.
 */
export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    if (!(await ensureRedis())) return null;
    const cached = await redisClient.get(key);
    return cached ? (JSON.parse(cached) as T) : null;
  } catch (error) {
    console.error("Cache read error:", error instanceof Error ? error.message : error);
    return null;
  }
}

/**
 * Write a JSON value to Redis with a TTL (seconds).
 * Failures are logged and swallowed so the request still succeeds from the DB.
 */
export async function cacheSet(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  try {
    if (!(await ensureRedis())) return;
    await redisClient.set(key, JSON.stringify(value), { EX: ttlSeconds });
  } catch (error) {
    console.error("Cache write error:", error instanceof Error ? error.message : error);
  }
}

/**
 * Invalidate every cached restaurant entry (detail + search results).
 * Called after restaurant create/update so writers never leave stale reads.
 */
export async function invalidateRestaurantCache(): Promise<number> {
  try {
    if (!(await ensureRedis())) return 0;
    let deleted = 0;
    for await (const key of redisClient.scanIterator({
      MATCH: `${RESTAURANT_CACHE_PREFIX}*`,
      COUNT: 100,
    })) {
      const keys = Array.isArray(key) ? key : [key];
      if (keys.length === 0) continue;
      deleted += await redisClient.del(keys);
    }
    return deleted;
  } catch (error) {
    console.error("Cache invalidation error:", error instanceof Error ? error.message : error);
    return 0;
  }
}
