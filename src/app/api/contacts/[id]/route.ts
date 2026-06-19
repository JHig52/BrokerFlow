import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

// GET /api/contacts/[id] — contact detail with all linked deals
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const admin = await createAdminClient();

  const { data, error } = await admin
    .from("contacts")
    .select(`
      *,
      deals(id, stage, developer, project, unit_type, unit_price, last_stage_change, updated_at, deleted_at, archived_at)
    `)
    .eq("id", id)
    .eq("user_id", userId)
    .single();

  if (error || !data) return NextResponse.json({ error: "Contact not found" }, { status: 404 });
  return NextResponse.json(data);
}

// PATCH /api/contacts/[id] — update contact fields
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const allowed = ["full_name", "phone", "alt_phone", "email", "occupation", "address", "notes"] as const;
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };

  for (const key of allowed) {
    if (!(key in body)) continue;
    const v = body[key];
    if (v === null || v === "") { updates[key] = null; continue; }
    if (typeof v !== "string") return NextResponse.json({ error: `${key} must be a string` }, { status: 400 });
    updates[key] = v.trim().slice(0, key === "notes" ? 5000 : 500);
  }

  if (updates.full_name === null) {
    return NextResponse.json({ error: "full_name cannot be empty" }, { status: 400 });
  }

  const admin = await createAdminClient();
  const { data, error } = await admin
    .from("contacts")
    .update(updates)
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

// DELETE /api/contacts/[id]
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const admin = await createAdminClient();

  const { error } = await admin
    .from("contacts")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
