import { NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

// GET /api/billing
// Returns all subscription records for the current user, newest first.
// The UI uses the first active/paused/cancelled row as "current plan".
export async function GET() {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = await createAdminClient();
  const { data, error } = await admin
    .from("subscriptions")
    .select(
      "id, plan_id, status, amount, current_period_end, paused_at, paused_months_used, activated_at, created_at, updated_at"
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) return serverError(error, "billing");
  return NextResponse.json(data ?? []);
}
