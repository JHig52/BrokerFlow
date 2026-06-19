import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";
import { getUserPlanId, isFree, FREE_DEAL_LIMIT } from "@/lib/subscription";
import { pickDealFields } from "@/lib/validate";

const DEAL_SELECT = "id, stage, buyer_name, project, developer, unit_no, unit_type, unit_price, updated_at, last_stage_change";

// GET /api/deals — list all deals for the current user
// ?archived=1 → return archived deals instead of active ones
//
// Resilient to migration 008 not yet applied: if deleted_at / archived_at columns
// don't exist, falls back to a simple query with no soft-delete/archive filter.
// Safe because pre-migration all deals are effectively "active" by definition.
export async function GET(req: NextRequest) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const archived = url.searchParams.get("archived") === "1";

  const admin = await createAdminClient();

  // ── Try full query with lifecycle columns ─────────────────────────────────
  let query = admin
    .from("deals")
    .select(DEAL_SELECT)
    .eq("user_id", userId)
    .is("deleted_at", null);

  if (archived) {
    query = query.not("archived_at", "is", null);
  } else {
    query = query.is("archived_at", null);
  }

  const { data, error } = await query.order("updated_at", { ascending: false });

  // ── Fallback: migration 008 not applied yet — skip lifecycle filters ───────
  if (error?.message?.includes("does not exist")) {
    const { data: fallback, error: fallbackError } = await admin
      .from("deals")
      .select(DEAL_SELECT)
      .eq("user_id", userId)
      .order("updated_at", { ascending: false });

    if (fallbackError) return NextResponse.json({ error: fallbackError.message }, { status: 500 });
    // In fallback mode only return non-archived view (no lifecycle columns to filter on)
    return NextResponse.json(archived ? [] : fallback);
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

// POST /api/deals — create a new deal
export async function POST(req: NextRequest) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Free tier: cap at FREE_DEAL_LIMIT *active* (not turned-over, not deleted/archived) deals
  const planId = await getUserPlanId();
  if (isFree(planId)) {
    const admin = await createAdminClient();
    const baseCountQuery = admin
      .from("deals")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .neq("stage", "turned_over");

    const { count: rawCount, error: countErr } = await baseCountQuery
      .is("deleted_at", null)
      .is("archived_at", null);
    let count = rawCount;

    // Migration 008 not applied — fall back without lifecycle filters
    if (countErr?.message?.includes("does not exist")) {
      ({ count } = await baseCountQuery);
    }

    if ((count ?? 0) >= FREE_DEAL_LIMIT) {
      return NextResponse.json(
        { error: "free_limit_reached", limit: FREE_DEAL_LIMIT },
        { status: 402 }
      );
    }
  }

  const body = await req.json().catch(() => null);
  const { fields, error: validationError } = pickDealFields(body, { requireBuyerName: true });
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  // Strip any fields that don't yet exist in the DB (migration 008 columns).
  // If the insert fails with "column … does not exist", retry without those fields.
  const admin = await createAdminClient();
  const tryInsert = async (insertFields: Record<string, unknown>) => {
    const { data, error } = await admin
      .from("deals")
      .insert({ ...insertFields, user_id: userId })
      .select()
      .single();
    return { data, error };
  };

  let { data, error } = await tryInsert(fields);

  // Retry without migration-008/013 columns if they don't exist yet
  if (error?.message?.includes("does not exist")) {
    const safeFields = { ...fields };
    delete (safeFields as Record<string, unknown>).property_type;
    delete (safeFields as Record<string, unknown>).deleted_at;
    delete (safeFields as Record<string, unknown>).archived_at;
    delete (safeFields as Record<string, unknown>).contact_id;
    ({ data, error } = await tryInsert(safeFields));
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
