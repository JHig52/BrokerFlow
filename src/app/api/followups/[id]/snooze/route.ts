import { NextRequest, NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

// POST /api/followups/[id]/snooze
// Body: { days?: number }  (default: 2 days)
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const days = typeof body.days === "number" && Number.isFinite(body.days)
    ? Math.min(Math.max(Math.round(body.days), 1), 30)
    : 2;

  const snoozedUntil = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

  const admin = await createAdminClient();
  const { error } = await admin
    .from("deals")
    .update({ snoozed_until: snoozedUntil, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", userId);

  if (error) return serverError(error, "followups/[id]/snooze");

  return NextResponse.json({ snoozed_until: snoozedUntil });
}
