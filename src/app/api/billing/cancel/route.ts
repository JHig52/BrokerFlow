import { NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

// POST /api/billing/cancel
// Cancels the active or paused subscription.
// Access is retained until current_period_end (no immediate lock-out).
export async function POST() {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = await createAdminClient();

  const { data: sub } = await admin
    .from("subscriptions")
    .select("id, status, current_period_end")
    .eq("user_id", userId)
    .in("status", ["active", "paused"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!sub) {
    return NextResponse.json({ error: "No active subscription to cancel" }, { status: 400 });
  }

  const { data, error } = await admin
    .from("subscriptions")
    .update({
      status:     "cancelled",
      updated_at: new Date().toISOString(),
    })
    .eq("id", sub.id)
    .select()
    .single();

  if (error) return serverError(error, "billing/cancel");

  return NextResponse.json({
    ...data,
    // Current period end tells the client when access expires
    accessUntil: sub.current_period_end,
  });
}
