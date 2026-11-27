import { buildSearchCacheKey } from "../cache";

describe("buildSearchCacheKey", () => {
  it("is stable regardless of skill order", () => {
    const a = buildSearchCacheKey({ location: "Mumbai" }, ["React", "TypeScript"]);
    const b = buildSearchCacheKey({ location: "Mumbai" }, ["TypeScript", "React"]);
    expect(a).toBe(b);
  });

  it("is case-insensitive for both skills and location", () => {
    const a = buildSearchCacheKey({ location: "Mumbai" }, ["React"]);
    const b = buildSearchCacheKey({ location: "mumbai" }, ["react"]);
    expect(a).toBe(b);
  });

  it("differs when filters differ", () => {
    const a = buildSearchCacheKey({ location: "Mumbai" }, ["React"]);
    const b = buildSearchCacheKey({ location: "Mumbai", remoteOnly: true }, ["React"]);
    expect(a).not.toBe(b);
  });

  it("differs when skills differ", () => {
    const a = buildSearchCacheKey({}, ["React"]);
    const b = buildSearchCacheKey({}, ["React", "TypeScript"]);
    expect(a).not.toBe(b);
  });
});

describe("cacheGet/cacheSet without REDIS_URL", () => {
  const originalRedisUrl = process.env.REDIS_URL;

  beforeEach(() => {
    delete process.env.REDIS_URL;
    jest.resetModules();
  });

  afterEach(() => {
    process.env.REDIS_URL = originalRedisUrl;
  });

  it("cacheGet resolves to null instead of throwing", async () => {
    const { cacheGet } = await import("../cache");
    await expect(cacheGet("any-key")).resolves.toBeNull();
  });

  it("cacheSet resolves without throwing", async () => {
    const { cacheSet } = await import("../cache");
    await expect(cacheSet("any-key", { foo: "bar" })).resolves.toBeUndefined();
  });
});
