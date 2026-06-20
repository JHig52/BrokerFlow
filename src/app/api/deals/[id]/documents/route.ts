import { NextRequest, NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";
import { DOC_ITEMS, type FinancingType } from "@/types/deal-detail";

const VALID_STATUSES = new Set(["not_requested", "requested", "received", "rejected", "expired"]);
const VALID_FINANCING = new Set<string>(["bank_loan", "in_house", "pagibig"]);

// GET /api/deals/[id]/documents — returns deal_documents rows, seeding them if they don't exist yet
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: dealId } = await params;
  const admin = await createAdminClient();

  const { data: deal } = await admin
    .from("deals")
    .select("id, financing_type, checked_docs")
    .eq("id", dealId)
    .eq("user_id", userId)
    .single();

  if (!deal) return NextResponse.json({ error: "Deal not found" }, { status: 404 });

  // Check if document rows already exist
  const { data: existing } = await admin
    .from("deal_documents")
    .select("*")
    .eq("deal_id", dealId)
    .order("doc_key");

  if (existing && existing.length > 0) {
    return NextResponse.json(existing);
  }

  // Seed from DOC_ITEMS for this financing type, migrating checked_docs if present
  const financingType = VALID_FINANCING.has(deal.financing_type ?? "") ? deal.financing_type as FinancingType : "bank_loan";
  const items = DOC_ITEMS[financingType];
  const checkedSet = new Set<string>(Array.isArray(deal.checked_docs) ? deal.checked_docs : []);
  const now = new Date().toISOString();

  const rows = items.map((item) => ({
    deal_id:      dealId,
    doc_key:      item.id,
    label:        item.label,
    status:       checkedSet.has(item.id) ? "received" : "not_requested",
    received_at:  checkedSet.has(item.id) ? now : null,
    updated_at:   now,
  }));

  const { data: seeded, error } = await admin
    .from("deal_documents")
    .upsert(rows, { onConflict: "deal_id,doc_key" })
    .select();

  if (error) return serverError(error, "deals/[id]/documents");
  return NextResponse.json(seeded ?? rows);
}

// PATCH /api/deals/[id]/documents — update a single document's status
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: dealId } = await params;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { doc_key, status, notes, expires_at } = body as Record<string, unknown>;
  if (typeof doc_key !== "string") return NextResponse.json({ error: "doc_key required" }, { status: 400 });
  if (typeof status !== "string" || !VALID_STATUSES.has(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const admin = await createAdminClient();

  // Verify deal ownership
  const { data: deal } = await admin.from("deals").select("id").eq("id", dealId).eq("user_id", userId).single();
  if (!deal) return NextResponse.json({ error: "Deal not found" }, { status: 404 });

  const now = new Date().toISOString();
  const updates: Record<string, unknown> = { status, updated_at: now };

  if (status === "requested")  updates.requested_at = now;
  if (status === "received")   updates.received_at  = now;

  if (typeof notes === "string") updates.notes = notes.trim().slice(0, 500) || null;
  if (typeof expires_at === "string") {
    const d = new Date(expires_at);
    updates.expires_at = isNaN(d.getTime()) ? null : d.toISOString().split("T")[0];
  }

  const { data, error } = await admin
    .from("deal_documents")
    .update(updates)
    .eq("deal_id", dealId)
    .eq("doc_key", doc_key)
    .select()
    .single();

  if (error) return serverError(error, "deals/[id]/documents");
  return NextResponse.json(data);
}
