import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { store, fakeRedis, ensureRedisMock } = vi.hoisted(() => {
  const store = new Map<string, string>();

  const scan = async function* (options?: { MATCH?: string }) {
    const prefix = (options?.MATCH ?? "*").replace(/\*$/, "");
    for (const key of [...store.keys()]) {
      if (key.startsWith(prefix)) yield key;
    }
  };

  const fakeRedis = {
    get: vi.fn(async (key: string) => store.get(key) ?? null),
    set: vi.fn(async (key: string, value: string, _options?: { EX?: number }) => {
      store.set(key, value);
      return "OK";
    }),
    del: vi.fn(async (keys: string | string[]) => {
      const list = Array.isArray(keys) ? keys : [keys];
      let removed = 0;
      for (const key of list) {
        if (store.delete(key)) removed += 1;
      }
      return removed;
    }),
    scanIterator: vi.fn(scan),
  };

  const ensureRedisMock = vi.fn(async () => true);

  return { store, fakeRedis, ensureRedisMock };
});

vi.mock("../src/utils/redis", () => ({ default: fakeRedis, ensureRedis: ensureRedisMock }));

import { cacheGet, cacheSet, invalidateRestaurantCache, CACHE_TTL } from "../src/utils/cache";

let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  store.clear();
  vi.clearAllMocks();
  ensureRedisMock.mockResolvedValue(true);
  consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  consoleErrorSpy.mockRestore();
});

describe("cache helpers", () => {
  it("returns null on a cache miss", async () => {
    const result = await cacheGet("restaurant:detail:missing");
    expect(result).toBeNull();
    expect(fakeRedis.get).toHaveBeenCalledWith("restaurant:detail:missing");
  });

  it("stores JSON with a TTL and reads it back parsed", async () => {
    const value = { _id: "r1", restaurantName: "Mama's Kitchen" };

    await cacheSet("restaurant:detail:r1", value, CACHE_TTL.restaurant);

    expect(fakeRedis.set).toHaveBeenCalledWith(
      "restaurant:detail:r1",
      JSON.stringify(value),
      { EX: CACHE_TTL.restaurant }
    );
    expect(await cacheGet("restaurant:detail:r1")).toEqual(value);
  });

  it("fails open when Redis is not configured", async () => {
    ensureRedisMock.mockResolvedValue(false);

    expect(await cacheGet("any")).toBeNull();
    await cacheSet("any", { a: 1 }, 10);

    expect(fakeRedis.get).not.toHaveBeenCalled();
    expect(fakeRedis.set).not.toHaveBeenCalled();
  });

  it("fails open when a Redis command throws", async () => {
    fakeRedis.get.mockRejectedValueOnce(new Error("connection lost"));

    expect(await cacheGet("restaurant:detail:r1")).toBeNull();
    expect(consoleErrorSpy).toHaveBeenCalled();
  });
});

describe("invalidateRestaurantCache", () => {
  it("deletes only restaurant:* keys and returns the count", async () => {
    store.set("restaurant:detail:r1", "{}");
    store.set("restaurant:detail:r2", "{}");
    store.set("restaurant:search:Lagos", "{}");
    store.set("unrelated:key", "{}");

    const deleted = await invalidateRestaurantCache();

    expect(deleted).toBe(3);
    expect(store.has("unrelated:key")).toBe(true);
    expect(store.size).toBe(1);
  });

  it("returns 0 without throwing when Redis is unavailable", async () => {
    ensureRedisMock.mockResolvedValue(false);
    store.set("restaurant:detail:r1", "{}");

    await expect(invalidateRestaurantCache()).resolves.toBe(0);
    expect(store.size).toBe(1);
  });
});
