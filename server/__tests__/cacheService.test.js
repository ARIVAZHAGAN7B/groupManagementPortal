process.env.REDIS_URL = "";

const cacheService = require("../utils/cacheService");

describe("cacheService read-through caching & prefix invalidation", () => {
  beforeEach(async () => {
    await cacheService.delPrefix("test:");
  });

  test("getOrSet caches fetcher results and avoids duplicate calls within TTL", async () => {
    const fetcher = jest.fn().mockResolvedValue({ total: 42 });

    const first = await cacheService.getOrSet("test:groups:catalogue", 30, fetcher);
    const second = await cacheService.getOrSet("test:groups:catalogue", 30, fetcher);

    expect(first).toEqual({ total: 42 });
    expect(second).toEqual({ total: 42 });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  test("delPrefix invalidates all keys matching a prefix", async () => {
    await cacheService.set("test:phases:current", { id: 6 }, 30);
    await cacheService.set("test:phases:history", [{ id: 5 }], 30);
    await cacheService.set("test:other:item", "keep", 30);

    await cacheService.delPrefix("test:phases:");

    expect(await cacheService.get("test:phases:current")).toBeNull();
    expect(await cacheService.get("test:phases:history")).toBeNull();
    expect(await cacheService.get("test:other:item")).toBe("keep");
  });
});
