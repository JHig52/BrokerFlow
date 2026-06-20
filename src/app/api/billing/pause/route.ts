import { NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

// POST /api/billing/pause
// Pauses the active subscription. Max 2 months of pausing per year.
export async function POST() {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = await createAdminClient();

  // Find active subscription
  const { data: sub } = await admin
    .from("subscriptions")
    .select("id, status, paused_months_used, plan_id")
    .eq("user_id", userId)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!sub) {
    return NextResponse.json({ error: "No active subscription found" }, { status: 400 });
  }
  if (sub.plan_id === "per_deal") {
    return NextResponse.json({ error: "Per-deal plans cannot be paused" }, { status: 400 });
  }
  if (sub.paused_months_used >= 2) {
    return NextResponse.json(
      { error: "You've used your 2-month pause allowance for this year" },
      { status: 400 },
    );
  }

  const { data, error } = await admin
    .from("subscriptions")
    .update({
      status:     "paused",
      paused_at:  new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", sub.id)
    .select()
    .single();

  if (error) return serverError(error, "billing/pause");
  return NextResponse.json(data);
}
