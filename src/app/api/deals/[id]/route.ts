import { NextRequest, NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";
import { pickDealFields } from "@/lib/validate";

// GET /api/deals/[id] — full deal detail
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const admin = await createAdminClient();

  const [dealRes, activityRes] = await Promise.all([
    admin.from("deals").select("*").eq("id", id).eq("user_id", userId).single(),
    admin.from("deal_activity").select("*").eq("deal_id", id).order("created_at", { ascending: false }),
  ]);

  if (dealRes.error) return NextResponse.json({ error: "Deal not found" }, { status: 404 });
  return NextResponse.json({ deal: dealRes.data, activity: activityRes.data ?? [] });
}

// PATCH /api/deals/[id] — update stage, checked_docs, notes, etc.
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json().catch(() => null);

  // Whitelist fields — a request body must never write user_id, timestamps,
  // snoozed_until, or any column outside the agent-editable set.
  const { fields, error: validationError } = pickDealFields(body);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }
  if (Object.keys(fields).length === 0) {
    return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
  }

  const admin = await createAdminClient();
  const now = new Date().toISOString();
  const updates: Record<string, unknown> = { ...fields, updated_at: now };
  // Track last_stage_change separately so follow-up timer only resets on real stage moves
  if (fields.stage) updates.last_stage_change = now;

  const { data, error } = await admin
    .from("deals")
    .update(updates)
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) return serverError(error, "deals/[id]");

  // Keep the linked Contact current — the deal detail page is the actual
  // buyer-info edit surface, so propagate forward rather than requiring a
  // separate contact-edit flow.
  const BUYER_TO_CONTACT_FIELD: Record<string, string> = {
    buyer_name: "full_name",
    buyer_phone: "phone",
    buyer_alt_phone: "alt_phone",
    buyer_email: "email",
    buyer_occupation: "occupation",
    buyer_address: "address",
  };
  const contactUpdates: Record<string, unknown> = {};
  for (const [dealField, contactField] of Object.entries(BUYER_TO_CONTACT_FIELD)) {
    if (dealField in fields) contactUpdates[contactField] = fields[dealField];
  }
  if (data.contact_id && Object.keys(contactUpdates).length > 0) {
    await admin
      .from("contacts")
      .update({ ...contactUpdates, updated_at: now })
      .eq("id", data.contact_id);
  }

  return NextResponse.json(data);
}

// DELETE /api/deals/[id] — soft-delete if migration 008 ran; hard-delete otherwise
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const admin = await createAdminClient();

  // Try soft-delete first (migration 008 adds deleted_at)
  const { error } = await admin
    .from("deals")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", userId);

  if (error?.message?.includes("does not exist")) {
    // Migration 008 not applied — fall back to hard delete
    const { error: delError } = await admin
      .from("deals")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (delError) return serverError(delError, "deals/[id]");
    return NextResponse.json({ ok: true });
  }

  if (error) return serverError(error, "deals/[id]");
  return NextResponse.json({ ok: true });
}
