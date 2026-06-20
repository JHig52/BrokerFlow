import { NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

// POST /api/billing/resume
// Resumes a paused subscription.
// Extends current_period_end by the number of days it was paused.
// Increments paused_months_used (rounded up to nearest month).
export async function POST() {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = await createAdminClient();

  const { data: sub } = await admin
    .from("subscriptions")
    .select("id, status, paused_at, paused_months_used, current_period_end")
    .eq("user_id", userId)
    .eq("status", "paused")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!sub || !sub.paused_at) {
    return NextResponse.json({ error: "No paused subscription found" }, { status: 400 });
  }

  const now          = Date.now();
  const pausedAt     = new Date(sub.paused_at).getTime();
  const pausedMs     = now - pausedAt;
  const pausedDays   = Math.ceil(pausedMs / 86400000);
  const pausedMonths = Math.max(1, Math.ceil(pausedDays / 30));

  const newPausedMonthsUsed = sub.paused_months_used + pausedMonths;
  if (newPausedMonthsUsed > 2) {
    return NextResponse.json(
      { error: "Resuming would exceed your 2-month pause allowance. Please contact support." },
      { status: 400 },
    );
  }

  // Extend current_period_end by the paused duration so the agent doesn't lose paid days
  const baseEnd           = sub.current_period_end ? new Date(sub.current_period_end).getTime() : now;
  const extendedPeriodEnd = new Date(baseEnd + pausedMs).toISOString();

  const { data, error } = await admin
    .from("subscriptions")
    .update({
      status:             "active",
      paused_at:          null,
      paused_months_used: newPausedMonthsUsed,
      current_period_end: extendedPeriodEnd,
      updated_at:         new Date(now).toISOString(),
      resume_at:          new Date(now).toISOString(),
    })
    .eq("id", sub.id)
    .select()
    .single();

  if (error) return serverError(error, "billing/resume");
  return NextResponse.json(data);
}
