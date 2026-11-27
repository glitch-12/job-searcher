import Redis from "ioredis";

const SEARCH_CACHE_TTL_SECONDS = Number(process.env.JOB_SEARCH_CACHE_TTL_SECONDS) || 300;

let client: Redis | null | undefined;

// Caching is best-effort: if REDIS_URL is unset, or Redis is unreachable, every
// get/set below becomes a no-op rather than failing the request. We make a
// single connection attempt and never auto-retry, so a dead Redis disables
// caching for the life of the process instead of leaving background
// reconnect timers running (notably in CI, where REDIS_URL is set but no
// Redis service exists). A process restart is enough to pick it back up.
function getClient(): Redis | null {
  if (client !== undefined) return client;
  if (!process.env.REDIS_URL) {
    client = null;
    return client;
  }

  const redis = new Redis(process.env.REDIS_URL, {
    lazyConnect: true,
    connectTimeout: 1000,
    commandTimeout: 1000,
    retryStrategy: () => null,
  });
  redis.on("error", (err) => {
    console.warn("[cache] redis error:", err.message);
  });

  client = redis;
  return client;
}

export function buildSearchCacheKey(
  filters: { location?: string; remoteOnly?: boolean },
  skills: string[],
): string {
  const normalizedSkills = [...skills].map((s) => s.toLowerCase()).sort();
  return JSON.stringify({
    location: filters.location?.toLowerCase() ?? null,
    remoteOnly: filters.remoteOnly ?? null,
    skills: normalizedSkills,
  });
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const redis = getClient();
  if (!redis) return null;
  try {
    const raw = await redis.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function cacheSet(
  key: string,
  value: unknown,
  ttlSeconds: number = SEARCH_CACHE_TTL_SECONDS,
): Promise<void> {
  const redis = getClient();
  if (!redis) return;
  try {
    await redis.set(key, JSON.stringify(value), "EX", ttlSeconds);
  } catch {
    // best-effort cache write; ignore failures
  }
}

export async function closeCache(): Promise<void> {
  if (client) {
    client.disconnect();
  }
  client = undefined;
}

export { SEARCH_CACHE_TTL_SECONDS };
