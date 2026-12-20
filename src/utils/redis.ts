import { createClient } from "redis";
import dotenv from "dotenv";

dotenv.config();

const redisUrl = process.env.REDIS_URL;
const redisHost = process.env.REDIS_HOST;

const redisClient = createClient(
  redisUrl
    ? { url: redisUrl }
    : {
        password: process.env.REDIS_PASSWORD || undefined,
        socket: {
          host: redisHost || "127.0.0.1",
          port: Number(process.env.REDIS_PORT) || 6379,
        },
      }
);

let connecting: Promise<boolean> | null = null;

// Register the error listener before connecting so an unavailable Redis never
// crashes the API process.
redisClient.on("error", (err) => {
  console.error("Redis client error:", err instanceof Error ? err.message : err);
});

/**
 * Connect lazily and report whether Redis is available.
 * Returns `false` when Redis is not configured or cannot be reached — callers
 * should treat that as a cache miss and fall back to the database.
 */
export const ensureRedis = (): Promise<boolean> => {
  if (!redisUrl && !redisHost) return Promise.resolve(false);
  if (redisClient.isOpen) return Promise.resolve(true);
  if (!connecting) {
    connecting = redisClient
      .connect()
      .then(() => {
        console.log("Connected to Redis");
        return true;
      })
      .catch((err) => {
        console.error("Redis connection error:", err instanceof Error ? err.message : err);
        connecting = null;
        return false;
      });
  }
  return connecting;
};

if (redisUrl || redisHost) {
  void ensureRedis();
}

export default redisClient;
