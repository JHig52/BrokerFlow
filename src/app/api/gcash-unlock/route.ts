import { NextRequest, NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";
import { checkRateLimit, getClientIp, rateLimitedResponse, LIMITS } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const ip = getClientIp(req);
  const rl = checkRateLimit(`gcash:${ip}:${userId}`, LIMITS.sensitive);
  if (!rl.ok) return rateLimitedResponse(rl.resetAt);

  const body = await req.json().catch(() => ({})) as { referenceNumber?: string };
  const ref = body.referenceNumber ?? "";

  if (!/^\d{13}$/.test(ref)) {
    return NextResponse.json({ error: "Reference number must be exactly 13 digits" }, { status: 400 });
  }

  const admin = await createAdminClient();

  const { error } = await admin.from("profiles").update({
    is_unlocked:             true,
    payment_verified:        false,
    gcash_reference_number:  ref,
    subscription_status:     "gcash_pending",
  }).eq("id", userId);

  if (error) return serverError(error, "gcash-unlock");
  return NextResponse.json({ ok: true });
}
