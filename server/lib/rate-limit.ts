import 'server-only';
import { ApiError } from './http';

/** Simple fixed-window limiter (per process). Used for auth, link passwords and invites. */
type G = { __nudgeRate?: Map<string, { count: number; resetAt: number }> };
const g = globalThis as unknown as G;
const buckets = (g.__nudgeRate ??= new Map());

export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  b.count++;
  if (b.count > max) throw new ApiError(429, 'rate_limited', 'Too many attempts. Please wait and try again.');
}
