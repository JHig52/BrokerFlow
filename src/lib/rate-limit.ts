import { NextRequest, NextResponse } from "next/server";

interface WindowStore {
  timestamps: number[];
}

// In-memory store — single instance only. Swap for Upstash Redis on multi-instance.
const store = new Map<string, WindowStore>();

// Prune entries older than 1 hour every 5 minutes to prevent memory bloat.
// unref() so this timer doesn't keep the Node process alive when idle.
setInterval(() => {
  const cutoff = Date.now() - 60 * 60 * 1000;
  for (const [key, entry] of store) {
    const firstValid = entry.timestamps.findIndex((t) => t > cutoff);
    if (firstValid === -1) {
      store.delete(key);
    } else if (firstValid > 0) {
      entry.timestamps.splice(0, firstValid);
    }
  }
}, 5 * 60 * 1000).unref();

interface RateLimitOptions {
  max: number;       // max requests
  windowMs: number;  // sliding window in milliseconds
}

interface RateLimitResult {
  ok: boolean;
  remaining: number;
  resetAt: number; // unix ms when oldest request in window expires
}

export function checkRateLimit(key: string, opts: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  const cutoff = now - opts.windowMs;

  let entry = store.get(key);
  if (!entry) {
    entry = { timestamps: [] };
    store.set(key, entry);
  }

  // Slide the window in-place — no allocation
  const firstValid = entry.timestamps.findIndex((t) => t > cutoff);
  if (firstValid === -1) {
    entry.timestamps = [];
  } else if (firstValid > 0) {
    entry.timestamps.splice(0, firstValid);
  }

  const count = entry.timestamps.length;
  const resetAt = count > 0 ? entry.timestamps[0] + opts.windowMs : now + opts.windowMs;

  if (count >= opts.max) {
    return { ok: false, remaining: 0, resetAt };
  }

  entry.timestamps.push(now);
  return { ok: true, remaining: opts.max - count - 1, resetAt };
}

export function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    req.headers.get("x-real-ip") ??
    "unknown"
  );
}

/** Returns a 429 response with Retry-After header. */
export function rateLimitedResponse(resetAt: number): NextResponse {
  const retryAfterSeconds = Math.ceil((resetAt - Date.now()) / 1000);
  return NextResponse.json(
    { error: "Too many requests. Please slow down." },
    {
      status: 429,
      headers: {
        "Retry-After": String(Math.max(retryAfterSeconds, 1)),
        "X-RateLimit-Reset": String(resetAt),
      },
    }
  );
}

// Named presets for common route categories
export const LIMITS = {
  /** Public endpoints (no auth) — key by IP */
  public: { max: 30, windowMs: 60_000 } satisfies RateLimitOptions,
  /** Sensitive auth-gated actions (payment claims, code redemptions) — key by userId */
  sensitive: { max: 5, windowMs: 10 * 60_000 } satisfies RateLimitOptions,
  /** Code brute-force protection — key by userId */
  bruteForce: { max: 10, windowMs: 60 * 60_000 } satisfies RateLimitOptions,
  /** General authenticated API — key by ip:userId */
  general: { max: 60, windowMs: 60_000 } satisfies RateLimitOptions,
} as const;
