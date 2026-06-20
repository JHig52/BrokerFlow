import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { createAdminClient } from "@/lib/supabase/server";
import { logAuditEvent } from "@/lib/audit";

const SECRET = process.env.LEMONSQUEEZY_WEBHOOK_SECRET ?? "";

if (!SECRET) {
  console.error("[SECURITY] LEMONSQUEEZY_WEBHOOK_SECRET is not set — all webhook events will be rejected silently");
}

function verifySignature(payload: string, sig: string): boolean {
  if (!SECRET) return false;
  const digest = createHmac("sha256", SECRET).update(payload).digest("hex");
  try {
    return timingSafeEqual(Buffer.from(digest, "hex"), Buffer.from(sig, "hex"));
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const sig = req.headers.get("x-signature") ?? "";

  if (!verifySignature(rawBody, sig)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: {
    meta: { event_name: string; custom_data?: { user_id?: string } };
    data: { id: string };
  };

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { event_name: eventName, custom_data } = payload.meta;
  const userId = custom_data?.user_id;

  if (!userId) {
    console.error("[lemonsqueezy] webhook missing custom_data.user_id — configure Checkout Metadata in LS dashboard");
    return NextResponse.json({ ok: true });
  }

  const admin = await createAdminClient();

  if (eventName === "subscription_created" || eventName === "subscription_updated") {
    await admin.from("profiles").update({
      is_unlocked:         true,
      subscription_status: "active",
      subscription_id:     payload.data.id,
      payment_verified:    true,
    }).eq("id", userId);
    void logAuditEvent(admin, {
      userId,
      eventType: "subscription_updated",
      payload: { event: eventName, subscription_id: payload.data.id },
    });
  } else if (eventName === "subscription_payment_failed" || eventName === "subscription_cancelled") {
    await admin.from("profiles").update({
      is_unlocked:         false,
      subscription_status: "inactive",
    }).eq("id", userId);
    void logAuditEvent(admin, {
      userId,
      eventType: "unlock_revoked",
      payload: { event: eventName, subscription_id: payload.data.id },
    });
  }

  return NextResponse.json({ ok: true });
}
