import { createHash } from "node:crypto";

/*
 * Sliding-window rate limits. With Upstash Redis configured (UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN, or the KV_REST_API_*
 * names Vercel's integration creates) every server instance shares one count. Without it, or if Redis does not answer, each server
 * process keeps its own count in memory: fine for local work and a single server, weaker on serverless hosting.
 */
export type LimitResult = { ok: boolean; retryAfter: number };

const MAX_KEYS = 20_000;
const REDIS_TIMEOUT_MS = 1_500;

type Entry = { start: number; current: number; previous: number };
const memory = new Map<string, Entry>();

/** The same two-window estimate Upstash uses, so both backends behave alike. Refused calls are not counted. */
export function memoryLimit(key: string, limit: number, windowSec: number, now = Date.now()): LimitResult {
  const windowMs = windowSec * 1000;
  const start = Math.floor(now / windowMs) * windowMs;
  const old = memory.get(key);
  let entry: Entry;
  if (old?.start === start) entry = old;
  else entry = { start, current: 0, previous: old?.start === start - windowMs ? old.current : 0 };

  // Map keeps insertion order, so re-inserting makes this the most recently used key.
  memory.delete(key);
  memory.set(key, entry);
  if (memory.size > MAX_KEYS) memory.delete(memory.keys().next().value as string);

  const elapsed = (now - start) / windowMs;
  if (entry.previous * (1 - elapsed) + entry.current + 1 > limit) {
    // A count fades out over the window after it. Wait until enough of it has faded for one more call to fit.
    const fade = (count: number, room: number) => Math.max(0, 1 - room / count) * windowMs;
    const waitMs =
      entry.current + 1 > limit
        ? start + windowMs - now + fade(entry.current, limit - 1)
        : fade(entry.previous, limit - entry.current - 1) - (now - start);
    return { ok: false, retryAfter: Math.max(1, Math.ceil(waitMs / 1000)) };
  }
  entry.current += 1;
  return { ok: true, retryAfter: 0 };
}

export const clearMemoryLimits = () => memory.clear();

/** Emails and tokens are hashed, so neither is ever stored in Redis. */
export const hashKey = (value: string) => createHash("sha256").update(value).digest("hex").slice(0, 32);

const redisConfig = () => {
  const url = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "").trim();
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "").trim();
  return url && token ? { url, token } : null;
};

type Remote = { limit(key: string): Promise<{ success: boolean; reset: number; reason?: string }> };
const remotes = new Map<string, Promise<Remote>>();

function remoteFor(config: { url: string; token: string }, limit: number, windowSec: number) {
  const id = `${limit}:${windowSec}`;
  let remote = remotes.get(id);
  if (!remote) {
    remote = Promise.all([import("@upstash/ratelimit"), import("@upstash/redis")]).then(
      ([{ Ratelimit }, { Redis }]) =>
        new Ratelimit({
          redis: new Redis(config),
          limiter: Ratelimit.slidingWindow(limit, `${windowSec} s`),
          prefix: `boardprep:rl:${id}`,
          timeout: REDIS_TIMEOUT_MS,
        })
    );
    remotes.set(id, remote);
  }
  return remote;
}

/** After a failure, leave Redis alone for a while so requests do not each wait for it to time out. */
const REDIS_PAUSE_MS = 30_000;
let redisPausedUntil = 0;

export async function rateLimit(key: string, limit: number, windowSec: number): Promise<LimitResult> {
  const config = redisConfig();
  if (config && Date.now() >= redisPausedUntil) {
    try {
      const result = await (await remoteFor(config, limit, windowSec)).limit(key);
      // On a timeout Upstash answers "allowed"; count in memory instead of waving everyone through.
      if (result.reason === "timeout") throw new Error("timed out");
      // `reset` is the end of the window; the first call fits again a little after it.
      const waitSec = (result.reset - Date.now()) / 1000 + windowSec / limit;
      return { ok: result.success, retryAfter: result.success ? 0 : Math.max(1, Math.ceil(waitSec)) };
    } catch (err) {
      redisPausedUntil = Date.now() + REDIS_PAUSE_MS;
      console.warn("[rate-limit] Redis did not answer, counting in memory:", err instanceof Error ? err.message : err);
    }
  }
  return memoryLimit(key, limit, windowSec);
}
