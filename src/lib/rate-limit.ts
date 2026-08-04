/**
 * Best-effort request throttling. **This is not brute-force protection.**
 *
 * The store below is a module-level Map, so a limit is enforced per *function
 * instance*. This app is deployed on Vercel Fluid Compute, which runs many
 * instances concurrently and scales them out under load — so a documented
 * "5 requests / 10 minutes" limit is really 5 per instance, and an attacker
 * who keeps requesting simply lands on fresh instances with empty counters.
 * Instances are also recycled, which resets counters on their own.
 *
 * What it IS good for: damping accidental hammering — a retry loop, a
 * double-click, a misbehaving client. That is genuinely worth having.
 *
 * What it is NOT good for, and must not be relied on: beta-code brute forcing,
 * credential stuffing, payment-claim abuse, or anything where a determined
 * caller is the threat. LIMITS.sensitive and LIMITS.bruteForce are named
 * aspirationally; they do not deliver that guarantee in this deployment.
 *
 * To make it real, back it with shared state (Upstash Redis or equivalent) so
 * the counter is global rather than per-instance. Until then, treat any
 * security property attributed to this module as unproven.
 */
import { NextRequest, NextResponse } from "next/server";

interface WindowStore {
  timestamps: number[];
}

// Per-instance, in-memory. See the module comment: this does NOT give a global
// limit on Fluid Compute. Swap for Upstash Redis to make the counter shared.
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
