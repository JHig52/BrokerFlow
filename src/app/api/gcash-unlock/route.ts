import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({})) as { referenceNumber?: string };
  const ref = body.referenceNumber ?? "";

  if (!/^\d{13}$/.test(ref)) {
    return NextResponse.json({ error: "Reference number must be exactly 13 digits" }, { status: 400 });
  }

  const admin = await createAdminClient();

  // Try full update (requires migration 009 columns)
  let { error } = await admin.from("profiles").update({
    is_unlocked:             true,
    payment_verified:        false,
    gcash_reference_number:  ref,
    subscription_status:     "gcash_pending",
  }).eq("id", userId);

  // Migration 009 not applied yet — fall back to only setting is_unlocked
  if (error?.message?.includes("does not exist")) {
    ({ error } = await admin.from("profiles")
      .update({ is_unlocked: true })
      .eq("id", userId));
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
