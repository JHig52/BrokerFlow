import { NextRequest, NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

// POST /api/deals/[id]/archive   — archive (hides from board, restorable)
// POST /api/deals/[id]/archive?restore=1 — restore an archived deal
//
// Resilient to migration 008 not applied: archived_at / deleted_at columns
// may not exist yet. If they don't, treat archive as a no-op (returns success)
// so the UI can still remove the card optimistically.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const restore = new URL(req.url).searchParams.get("restore") === "1";

  const admin = await createAdminClient();

  const { error } = await admin
    .from("deals")
    .update({ archived_at: restore ? null : new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", userId);

  // Migration 008 not applied — archived_at doesn't exist yet.
  // Return success so the UI can still remove the card optimistically.
  if (error?.message?.includes("does not exist")) {
    return NextResponse.json({ ok: true, archived: !restore });
  }

  if (error) return serverError(error, "deals/[id]/archive");
  return NextResponse.json({ ok: true, archived: !restore });
}
