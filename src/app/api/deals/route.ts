import { NextRequest, NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";
import { pickDealFields } from "@/lib/validate";
import { checkRateLimit, getClientIp, rateLimitedResponse, LIMITS } from "@/lib/rate-limit";
import { findMatchingContact } from "@/lib/contacts/matchContact";

const DEAL_SELECT = "id, stage, buyer_name, project, developer, unit_no, unit_type, unit_price, updated_at, last_stage_change, contact_id";

// GET /api/deals — list all deals for the current user
// ?archived=1 → return archived deals instead of active ones
//
// Resilient to migration 008 not yet applied: if deleted_at / archived_at columns
// don't exist, falls back to a simple query with no soft-delete/archive filter.
// Safe because pre-migration all deals are effectively "active" by definition.
export async function GET(req: NextRequest) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = checkRateLimit(`deals:${getClientIp(req)}:${userId}`, LIMITS.general);
  if (!rl.ok) return rateLimitedResponse(rl.resetAt);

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

    if (fallbackError) return serverError(error, "deals");
    // In fallback mode only return non-archived view (no lifecycle columns to filter on)
    return NextResponse.json(archived ? [] : fallback);
  }

  if (error) return serverError(error, "deals");
  return NextResponse.json(data);
}

// POST /api/deals — create a new deal
export async function POST(req: NextRequest) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = checkRateLimit(`deals:${getClientIp(req)}:${userId}`, LIMITS.general);
  if (!rl.ok) return rateLimitedResponse(rl.resetAt);

  const body = await req.json().catch(() => null);
  const { fields, error: validationError } = pickDealFields(body, { requireBuyerName: true });
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  // Strip any fields that don't yet exist in the DB (migration 008 columns).
  // If the insert fails with "column … does not exist", retry without those fields.
  const admin = await createAdminClient();

  // Every deal should resolve to a real Contact record. If the client didn't
  // explicitly link one (AddDealModal's typeahead), match by phone against
  // this agent's existing contacts, or create a new one from the buyer
  // fields just entered.
  if (!fields.contact_id) {
    const { data: existingContacts } = await admin
      .from("contacts")
      .select("id, phone")
      .eq("user_id", userId);

    const matchedId = findMatchingContact(
      typeof fields.buyer_phone === "string" ? fields.buyer_phone : null,
      existingContacts ?? []
    );

    if (matchedId) {
      fields.contact_id = matchedId;
    } else {
      const { data: newContact } = await admin
        .from("contacts")
        .insert({
          user_id: userId,
          full_name: fields.buyer_name,
          phone: fields.buyer_phone ?? null,
          email: fields.buyer_email ?? null,
          occupation: fields.buyer_occupation ?? null,
          address: fields.buyer_address ?? null,
        })
        .select("id")
        .single();
      if (newContact) fields.contact_id = newContact.id;
    }
  }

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

  if (error) return serverError(error, "deals");
  return NextResponse.json(data, { status: 201 });
}
