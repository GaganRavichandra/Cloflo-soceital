export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export class SlidingWindowRateLimiter {
  private hits = new Map<string, number[]>();

  check(key: string, maxHits: number, windowMs: number, nowMs = Date.now()): RateLimitResult {
    const cutoff = nowMs - windowMs;
    const prev = (this.hits.get(key) || []).filter((ts) => ts > cutoff);
    if (prev.length >= maxHits) {
      const oldest = prev[0] ?? nowMs;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000));
      this.hits.set(key, prev);
      return { allowed: false, remaining: 0, retryAfterSec };
    }
    prev.push(nowMs);
    this.hits.set(key, prev);
    return {
      allowed: true,
      remaining: Math.max(0, maxHits - prev.length),
      retryAfterSec: 0,
    };
  }

  reset() {
    this.hits.clear();
  }
}

export function getClientIp(headers: Record<string, string | string[] | undefined>): string {
  const fwd = headers["x-forwarded-for"] || headers["X-Forwarded-For"];
  if (typeof fwd === "string" && fwd.trim()) {
    return fwd.split(",")[0].trim();
  }
  if (Array.isArray(fwd) && fwd[0]) {
    return fwd[0].split(",")[0].trim();
  }
  const realIp = headers["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim()) return realIp.trim();
  return "127.0.0.1";
}
