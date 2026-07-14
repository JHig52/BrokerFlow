import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

export const FREE_DEAL_LIMIT = 5;

/**
 * Returns "pro" when the user's account is unlocked, null otherwise.
 * Callers can use isFree(planId) exactly as before.
 */
export async function getUserPlanId(): Promise<string | null> {
  // Dev bypass: the dev account always gets full Pro access in development.
  if (process.env.NODE_ENV === "development" && process.env.DEV_USER_ID) {
    return "pro";
  }

  // Free Beta Mode: every authenticated user is unlocked, computed on every call.
  // Never written to profiles.is_unlocked — unsetting the flag instantly restores
  // real per-user gating with no data to revert.
  if (process.env.NEXT_PUBLIC_FREE_BETA_MODE === "true") {
    return "pro";
  }

  const userId = await resolveUserId();
  if (!userId) return null;

  const admin = await createAdminClient();
  const { data } = await admin
    .from("profiles")
    .select("is_unlocked, beta_expires_at")
    .eq("id", userId)
    .single();

  if (!data?.is_unlocked) return null;

  // Lazy expiry: if this is a beta user whose trial has ended, revoke access
  if (data.beta_expires_at && new Date(data.beta_expires_at) < new Date()) {
    await admin
      .from("profiles")
      .update({ is_unlocked: false })
      .eq("id", userId);
    return null;
  }

  return "pro";
}

/** True when user has no active paid subscription. */
export function isFree(planId: string | null): boolean {
  return planId === null;
}

/** Returns true when the user's account is unlocked (paid). */
export async function isUnlocked(): Promise<boolean> {
  return (await getUserPlanId()) !== null;
}

/** @deprecated No longer used — team features are part of Pro. */
export function isTeamPlan(_planId: string | null): boolean {
  return false;
}
