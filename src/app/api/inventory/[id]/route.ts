import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";
import { pickInventoryFields } from "@/lib/validate";

type Params = { params: Promise<{ id: string }> };

// PATCH /api/inventory/[id] — update an inventory item (owner only)
export async function PATCH(req: NextRequest, { params }: Params) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const { fields, error: validationError } = pickInventoryFields(body);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const admin = await createAdminClient();

  const tryUpdate = async (updateFields: Record<string, unknown>) =>
    admin
      .from("inventory")
      .update({ ...updateFields, last_updated: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", userId)
      .select()
      .single();

  let { data, error } = await tryUpdate(fields);

  // Fallback: photo_urls column not migrated yet — retry without it
  if (error?.message?.includes("does not exist")) {
    const safeFields = { ...fields };
    delete (safeFields as Record<string, unknown>).photo_urls;
    ({ data, error } = await tryUpdate(safeFields));
  }

  if (!data && !error) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

// DELETE /api/inventory/[id] — remove an inventory item (owner only)
export async function DELETE(_req: NextRequest, { params }: Params) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const admin = await createAdminClient();
  const { error } = await admin
    .from("inventory")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return new NextResponse(null, { status: 204 });
}
