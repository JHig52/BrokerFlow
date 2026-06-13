import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";
import { staleCutoffISO } from "@/lib/constants";

// GET /api/followups — deals needing follow-up for the current user
// A deal needs follow-up when:
//   stage ≠ turned_over  AND
//   last_stage_change is older than 3 days  AND
//   snoozed_until IS NULL or has passed
export async function GET() {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const cutoff = staleCutoffISO();
  const now    = new Date().toISOString();

  const admin = await createAdminClient();

  const buildQuery = () =>
    admin
      .from("deals")
      .select("id, buyer_name, stage, last_stage_change, developer, project, snoozed_until")
      .eq("user_id", userId)
      .neq("stage", "turned_over")
      .lt("last_stage_change", cutoff)
      .or(`snoozed_until.is.null,snoozed_until.lt.${now}`)
      .order("last_stage_change", { ascending: true });

  // Exclude soft-deleted and archived deals (migration 008 columns)
  let { data, error } = await buildQuery()
    .is("deleted_at", null)
    .is("archived_at", null);

  // Migration 008 not applied — fall back without lifecycle filters
  if (error?.message?.includes("does not exist")) {
    ({ data, error } = await buildQuery());
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data ?? []);
}
