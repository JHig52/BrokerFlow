import { NextRequest, NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

// POST /api/deals/[id]/duplicate — clone a deal, reset stage + docs
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const admin = await createAdminClient();

  const { data: source, error: fetchErr } = await admin
    .from("deals")
    .select("*")
    .eq("id", id)
    .eq("user_id", userId)
    .single();

  if (fetchErr || !source) return NextResponse.json({ error: "Deal not found" }, { status: 404 });

  // Copy buyer + property info; reset stage, docs, and lifecycle fields
  const {
    id: _id, created_at: _c, updated_at: _u, last_stage_change: _l,
    deleted_at: _d, archived_at: _a, checked_docs: _cd, notes: _n,
    stage: _s, snoozed_until: _sn,
    ...copyable
  } = source;

  const { data: newDeal, error: insertErr } = await admin
    .from("deals")
    .insert({
      ...copyable,
      user_id:      userId,
      stage:        "new_lead",
      checked_docs: [],
      notes:        null,
    })
    .select()
    .single();

  if (insertErr) return serverError(insertErr, "deals/[id]/duplicate");
  return NextResponse.json(newDeal, { status: 201 });
}
