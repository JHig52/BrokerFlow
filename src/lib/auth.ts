/**
 * Centralized auth helper for API routes and server components.
 * The DEV_USER_ID bypass lives ONLY here so it can't drift per-route,
 * and is hard-gated to development builds.
 */
import { createClient } from "@/lib/supabase/server";

export async function resolveUserId(): Promise<string | null> {
  if (process.env.NODE_ENV === "development" && process.env.DEV_USER_ID) {
    return process.env.DEV_USER_ID;
  }
  if (process.env.NODE_ENV === "production" && process.env.DEV_USER_ID) {
    console.error("[SECURITY] DEV_USER_ID is set in a production environment — ignoring it");
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user?.id ?? null;
}
