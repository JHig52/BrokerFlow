import { NextRequest, NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIp, rateLimitedResponse, LIMITS } from "@/lib/rate-limit";

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim()).filter(Boolean);

export async function POST(req: NextRequest) {
  if (ADMIN_EMAILS.length === 0) {
    return NextResponse.json({ error: "Admin not configured" }, { status: 403 });
  }

  const rl = checkRateLimit(`admin-gcash:${getClientIp(req)}`, LIMITS.sensitive);
  if (!rl.ok) return rateLimitedResponse(rl.resetAt);

  // Verify caller is an admin email
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !ADMIN_EMAILS.includes(user.email ?? "")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const userId = typeof body?.userId === "string" ? body.userId.trim() : null;
  if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

  const admin = await createAdminClient();
  const { error } = await admin
    .from("profiles")
    .update({
      payment_verified: true,
      subscription_status: "gcash_verified",
      is_unlocked: true,
    })
    .eq("id", userId)
    .eq("subscription_status", "gcash_pending");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
