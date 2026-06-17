import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({})) as { code?: string };
  const code = (body.code ?? "").trim().toLowerCase();

  if (!code) {
    return NextResponse.json({ error: "No code provided" }, { status: 400 });
  }

  const admin = await createAdminClient();

  // Look up the beta code
  const { data: betaCode, error: lookupError } = await admin
    .from("beta_codes")
    .select("id, max_redemptions, redeemed_count, active")
    .eq("code", code)
    .single();

  if (lookupError || !betaCode) {
    return NextResponse.json({ error: "Invalid beta code" }, { status: 404 });
  }

  if (!betaCode.active) {
    return NextResponse.json({ error: "This beta has ended" }, { status: 410 });
  }

  if (betaCode.redeemed_count >= betaCode.max_redemptions) {
    return NextResponse.json({ error: "All beta slots are full" }, { status: 409 });
  }

  // Check if this user already redeemed this specific code
  const { data: existing } = await admin
    .from("beta_redemptions")
    .select("id")
    .eq("user_id", userId)
    .eq("code_id", betaCode.id)
    .maybeSingle();

  if (existing) {
    // Already redeemed — idempotent success (they might retry on page reload)
    return NextResponse.json({ ok: true });
  }

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);

  // Insert redemption row
  const { error: redemptionError } = await admin
    .from("beta_redemptions")
    .insert({ code_id: betaCode.id, user_id: userId, expires_at: expiresAt.toISOString() });

  if (redemptionError) {
    console.error("beta redeem: failed to insert redemption row", redemptionError);
    return NextResponse.json({ error: "Redemption failed" }, { status: 500 });
  }

  // Atomically increment redeemed_count only if it hasn't changed (optimistic lock)
  const { error: incrementError, count } = await admin
    .from("beta_codes")
    .update({ redeemed_count: betaCode.redeemed_count + 1 })
    .eq("id", betaCode.id)
    .eq("redeemed_count", betaCode.redeemed_count)
    .select();

  if (incrementError || count === 0) {
    // Another request won the race — rollback by deleting the redemption row
    await admin.from("beta_redemptions").delete().eq("user_id", userId).eq("code_id", betaCode.id);
    return NextResponse.json({ error: "All beta slots are full" }, { status: 409 });
  }

  // Unlock the user's profile
  const { error: profileError } = await admin
    .from("profiles")
    .update({ is_unlocked: true, beta_expires_at: expiresAt.toISOString() })
    .eq("id", userId);

  if (profileError) {
    console.error("beta redeem: failed to update profile", profileError);
    return NextResponse.json({ error: "Profile update failed" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
