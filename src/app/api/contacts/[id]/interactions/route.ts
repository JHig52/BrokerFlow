import { NextRequest, NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

// GET /api/contacts/[id]/interactions — timeline across all of a contact's deals
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: contactId } = await params;
  const admin = await createAdminClient();

  // Verify contact ownership
  const { data: contact } = await admin.from("contacts").select("id").eq("id", contactId).eq("user_id", userId).single();
  if (!contact) return NextResponse.json({ error: "Contact not found" }, { status: 404 });

  const { data, error } = await admin
    .from("interactions")
    .select("id, deal_id, type, summary, next_action, next_action_date, created_at, deals!inner(contact_id, developer, project, unit_no)")
    .eq("deals.contact_id", contactId)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) return serverError(error, "contacts/[id]/interactions");

  const timeline = (data ?? []).map((row) => {
    const deal = row.deals as unknown as { developer: string | null; project: string | null; unit_no: string | null } | null;
    return {
      id: row.id,
      deal_id: row.deal_id,
      type: row.type,
      summary: row.summary,
      next_action: row.next_action,
      next_action_date: row.next_action_date,
      created_at: row.created_at,
      deal_label: deal ? [deal.developer, deal.project, deal.unit_no].filter(Boolean).join(" · ") : null,
    };
  });

  return NextResponse.json(timeline);
}
