import { NextRequest, NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";
import { pickLotCategoryFields } from "@/lib/validate";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const { fields, error: validationError } = pickLotCategoryFields(body);
  if (validationError) return NextResponse.json({ error: validationError }, { status: 400 });

  const admin = await createAdminClient();

  // lot_categories has no user_id — ownership is via its parent project,
  // so confirm that relationship before writing.
  const { data: category } = await admin
    .from("lot_categories")
    .select("id, projects!inner(user_id)")
    .eq("id", id)
    .eq("projects.user_id", userId)
    .single();
  if (!category) return NextResponse.json({ error: "Lot category not found" }, { status: 404 });

  const { data, error } = await admin
    .from("lot_categories")
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();

  if (error) return serverError(error, "lot-categories/[id]");
  return NextResponse.json(data);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const admin = await createAdminClient();

  const { data: category } = await admin
    .from("lot_categories")
    .select("id, projects!inner(user_id)")
    .eq("id", id)
    .eq("projects.user_id", userId)
    .single();
  if (!category) return NextResponse.json({ error: "Lot category not found" }, { status: 404 });

  const { error } = await admin.from("lot_categories").delete().eq("id", id);
  if (error) return serverError(error, "lot-categories/[id]");
  return NextResponse.json({ ok: true });
}
