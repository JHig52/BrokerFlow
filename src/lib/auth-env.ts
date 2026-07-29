/**
 * The DEV_USER_ID bypass gate — the single definition of "is the dev bypass on".
 *
 * This lives in its own module, with **no imports**, for one reason: `proxy.ts`
 * (the Next.js 16 middleware entry point) needs this predicate, and importing
 * `lib/auth.ts` there would pull the Supabase server client — and `next/headers`
 * with it — into the middleware runtime. Keeping the gate dependency-free lets
 * every caller share one definition without that coupling.
 *
 * Callers:
 *   - lib/auth.ts            resolveUserId() — returns the bypass user id
 *   - app/dashboard/layout.tsx  skips the auth redirect
 *   - proxy.ts               skips the route-protection redirect
 *
 * The gate is deliberately `=== "development"`, not `!== "production"`, so that
 * test and staging builds do not open it.
 */
export function isDevBypassActive(): boolean {
  return process.env.NODE_ENV === "development" && !!process.env.DEV_USER_ID;
}

/**
 * Warn once per call when DEV_USER_ID is present in a production build. The
 * variable is ignored there, but its presence means a deployment carries a
 * credential-shaped env var it should not have.
 */
export function warnIfDevUserIdInProduction(): void {
  if (process.env.NODE_ENV === "production" && process.env.DEV_USER_ID) {
    console.error("[SECURITY] DEV_USER_ID is set in a production environment — ignoring it");
  }
}
