import { NextRequest, NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

const VALID_TYPES = new Set(["call", "message", "site_visit", "email", "meeting", "note"]);

// GET /api/deals/[id]/interactions
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: dealId } = await params;
  const admin = await createAdminClient();

  // Verify deal ownership
  const { data: deal } = await admin.from("deals").select("id").eq("id", dealId).eq("user_id", userId).single();
  if (!deal) return NextResponse.json({ error: "Deal not found" }, { status: 404 });

  const { data, error } = await admin
    .from("interactions")
    .select("*")
    .eq("deal_id", dealId)
    .order("created_at", { ascending: false });

  if (error) return serverError(error, "deals/[id]/interactions");
  return NextResponse.json(data ?? []);
}

// POST /api/deals/[id]/interactions
export async function POST(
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

  const type = body.type;
  if (typeof type !== "string" || !VALID_TYPES.has(type)) {
    return NextResponse.json({ error: "Invalid interaction type" }, { status: 400 });
  }

  const summary     = typeof body.summary     === "string" ? body.summary.trim().slice(0, 2000)      || null : null;
  const next_action = typeof body.next_action === "string" ? body.next_action.trim().slice(0, 500)   || null : null;
  let   next_action_date: string | null = null;

  if (body.next_action_date) {
    const d = new Date(body.next_action_date);
    if (isNaN(d.getTime())) return NextResponse.json({ error: "Invalid next_action_date" }, { status: 400 });
    next_action_date = d.toISOString().split("T")[0];
  }

  const admin = await createAdminClient();

  // Verify deal ownership
  const { data: deal } = await admin.from("deals").select("id").eq("id", dealId).eq("user_id", userId).single();
  if (!deal) return NextResponse.json({ error: "Deal not found" }, { status: 404 });

  const { data, error } = await admin
    .from("interactions")
    .insert({ deal_id: dealId, user_id: userId, type, summary, next_action, next_action_date })
    .select()
    .single();

  if (error) return serverError(error, "deals/[id]/interactions");
  return NextResponse.json(data, { status: 201 });
}

// DELETE /api/deals/[id]/interactions?interaction_id=xxx
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: dealId } = await params;
  const interactionId = req.nextUrl.searchParams.get("interaction_id");
  if (!interactionId) return NextResponse.json({ error: "interaction_id required" }, { status: 400 });

  const admin = await createAdminClient();
  const { error } = await admin
    .from("interactions")
    .delete()
    .eq("id", interactionId)
    .eq("deal_id", dealId)
    .eq("user_id", userId);

  if (error) return serverError(error, "deals/[id]/interactions");
  return NextResponse.json({ ok: true });
}
