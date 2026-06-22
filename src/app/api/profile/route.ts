import { NextRequest, NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";
import { checkRateLimit, getClientIp, rateLimitedResponse, LIMITS } from "@/lib/rate-limit";

// GET /api/profile — returns { full_name, phone, email }
export async function GET(req: NextRequest) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = checkRateLimit(`profile:${getClientIp(req)}:${userId}`, LIMITS.general);
  if (!rl.ok) return rateLimitedResponse(rl.resetAt);

  const [admin, supabase] = await Promise.all([
    createAdminClient(),
    createClient(),
  ]);

  const [{ data: profile }, { data: { user } }] = await Promise.all([
    admin.from("profiles").select("full_name, phone").eq("id", userId).maybeSingle(),
    supabase.auth.getUser(),
  ]);

  return NextResponse.json({
    full_name: profile?.full_name ?? "",
    phone:     profile?.phone     ?? "",
    email:     user?.email        ?? user?.user_metadata?.email ?? "",
  });
}

// PATCH /api/profile — updates full_name and/or phone
export async function PATCH(req: NextRequest) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = checkRateLimit(`profile:${getClientIp(req)}:${userId}`, LIMITS.general);
  if (!rl.ok) return rateLimitedResponse(rl.resetAt);

  const body = await req.json().catch(() => ({})) as { full_name?: string; phone?: string };

  const full_name = typeof body.full_name === "string" ? body.full_name.trim() : undefined;
  const phone     = typeof body.phone     === "string" ? body.phone.trim()     : undefined;

  if (full_name === undefined && phone === undefined) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  const update: Record<string, string> = {};
  if (full_name !== undefined) update.full_name = full_name;
  if (phone     !== undefined) update.phone     = phone;

  const admin = await createAdminClient();

  // Upsert so missing profile rows are created automatically
  const { error } = await admin
    .from("profiles")
    .upsert({ id: userId, ...update }, { onConflict: "id" });

  if (error) return serverError(error, "profile");
  return NextResponse.json({ ok: true });
}
