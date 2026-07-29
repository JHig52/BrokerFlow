/**
 * Centralized auth helper for API routes and server components.
 *
 * The DEV_USER_ID bypass is gated by `isDevBypassActive()` in lib/auth-env.ts,
 * which is the one definition of that gate. Every caller — this helper, the
 * dashboard layout, and proxy.ts — goes through it, so the rule cannot drift
 * per-call-site the way it previously had.
 */
import { createClient } from "@/lib/supabase/server";
import { isDevBypassActive, warnIfDevUserIdInProduction } from "@/lib/auth-env";

export async function resolveUserId(): Promise<string | null> {
  if (isDevBypassActive()) {
    return process.env.DEV_USER_ID as string;
  }
  warnIfDevUserIdInProduction();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user?.id ?? null;
}
