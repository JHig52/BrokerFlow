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
export async function GET(req: NextRequest) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = checkRateLimit(`deals:${getClientIp(req)}:${userId}`, LIMITS.general);
  if (!rl.ok) return rateLimitedResponse(rl.resetAt);

  const url = new URL(req.url);
  const archived = url.searchParams.get("archived") === "1";

  const admin = await createAdminClient();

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

  const admin = await createAdminClient();

  // A client-supplied contact_id is only validated as a UUID *shape* by
  // pickDealFields — nothing there proves the contact belongs to the caller.
  // Without this check an agent could link their deal to a stranger's contact
  // row, and PATCH /api/deals/[id] would then propagate their buyer fields
  // straight into it. Ownership has to be confirmed before the id is trusted.
  if (fields.contact_id) {
    const { data: ownedContact } = await admin
      .from("contacts")
      .select("id")
      .eq("id", fields.contact_id)
      .eq("user_id", userId)
      .maybeSingle();

    if (!ownedContact) {
      return NextResponse.json({ error: "contact_id not found" }, { status: 400 });
    }
  }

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
      const { data: newContact, error: contactError } = await admin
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

      // Failing here used to be swallowed: contact_id stayed undefined and the
      // deal was created orphaned from the CRM layer, with no error and no log.
      // A deal that silently loses its contact link is worse than a failed
      // create the agent can retry.
      if (contactError || !newContact) {
        return serverError(contactError ?? new Error("Contact creation returned no row"), "deals");
      }
      fields.contact_id = newContact.id;
    }
  }

  const { data, error } = await admin
    .from("deals")
    .insert({ ...fields, user_id: userId })
    .select()
    .single();

  if (error) return serverError(error, "deals");
  return NextResponse.json(data, { status: 201 });
}
