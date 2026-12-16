/**
 * Fixed-window rate limiter. In-memory per server instance — adequate for the
 * MVP and demo. For multi-instance production, swap `store` for Upstash Redis
 * or a Postgres table (see README "Rate limiting").
 */
interface Bucket { count: number; resetAt: number }
const g = globalThis as { __lagaamRate?: Map<string, Bucket> };
const store = (g.__lagaamRate ??= new Map());

export const LIMITS = {
  report: { limit: 5, windowMs: 60 * 60_000 },
  upload: { limit: 10, windowMs: 60 * 60_000 },
  correction: { limit: 5, windowMs: 60 * 60_000 },
  goodDeed: { limit: 5, windowMs: 60 * 60_000 },
  track: { limit: 30, windowMs: 60_000 },
  login: { limit: 8, windowMs: 15 * 60_000 },
} as const;

export type LimitName = keyof typeof LIMITS;

export function rateLimit(name: LimitName, key: string, now = Date.now()): { ok: boolean; retryAfter: number } {
  const { limit, windowMs } = LIMITS[name];
  const k = `${name}:${key}`;
  const b = store.get(k);
  if (!b || b.resetAt <= now) {
    store.set(k, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }
  if (b.count >= limit) return { ok: false, retryAfter: Math.ceil((b.resetAt - now) / 1000) };
  b.count++;
  return { ok: true, retryAfter: 0 };
}

export function resetRateLimits() {
  store.clear();
}
