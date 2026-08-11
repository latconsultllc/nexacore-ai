// Minimal in-memory fixed-window rate limiter for public endpoints
// (web concierge, contact form, callback requests, demo scenarios).
// Adequate for a single-instance demo deployment; swap for a shared store
// (Redis/Upstash) before scaling to multiple instances.

declare global {
  var __nexacoreRateLimitBuckets: Map<string, { count: number; resetAt: number }> | undefined;
}

function buckets() {
  if (!globalThis.__nexacoreRateLimitBuckets) {
    globalThis.__nexacoreRateLimitBuckets = new Map();
  }
  return globalThis.__nexacoreRateLimitBuckets;
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; remaining: number } {
  const store = buckets();
  const now = Date.now();
  const bucket = store.get(key);

  if (!bucket || bucket.resetAt < now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1 };
  }

  if (bucket.count >= limit) {
    return { allowed: false, remaining: 0 };
  }

  bucket.count += 1;
  return { allowed: true, remaining: limit - bucket.count };
}
