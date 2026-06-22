import { NextRequest, NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";
import { checkRateLimit, getClientIp, rateLimitedResponse, LIMITS } from "@/lib/rate-limit";

// GET /api/contacts?q=search — list all contacts, optionally filtered
export async function GET(req: NextRequest) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = checkRateLimit(`contacts:${getClientIp(req)}:${userId}`, LIMITS.general);
  if (!rl.ok) return rateLimitedResponse(rl.resetAt);

  const q = req.nextUrl.searchParams.get("q")?.trim().slice(0, 100) ?? "";

  const admin = await createAdminClient();
  let query = admin
    .from("contacts")
    .select(`
      id, full_name, phone, alt_phone, email, occupation, address, notes, created_at, updated_at,
      deals(id, stage, developer, project, updated_at, deleted_at, archived_at)
    `)
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .order("updated_at", { ascending: false, foreignTable: "deals" });

  if (q) {
    query = query.or(`full_name.ilike.%${q}%,phone.ilike.%${q}%,email.ilike.%${q}%`);
  }

  const { data, error } = await query;
  if (error) return serverError(error, "contacts");
  return NextResponse.json(data ?? []);
}

// POST /api/contacts — create a new contact
export async function POST(req: NextRequest) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = checkRateLimit(`contacts:${getClientIp(req)}:${userId}`, LIMITS.general);
  if (!rl.ok) return rateLimitedResponse(rl.resetAt);

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const full_name = typeof body.full_name === "string" ? body.full_name.trim() : "";
  if (!full_name) return NextResponse.json({ error: "full_name is required" }, { status: 400 });

  const admin = await createAdminClient();
  const { data, error } = await admin
    .from("contacts")
    .insert({
      user_id:    userId,
      full_name,
      phone:      typeof body.phone      === "string" ? body.phone.trim()      || null : null,
      alt_phone:  typeof body.alt_phone  === "string" ? body.alt_phone.trim()  || null : null,
      email:      typeof body.email      === "string" ? body.email.trim()      || null : null,
      occupation: typeof body.occupation === "string" ? body.occupation.trim() || null : null,
      address:    typeof body.address    === "string" ? body.address.trim()    || null : null,
      notes:      typeof body.notes      === "string" ? body.notes.trim()      || null : null,
    })
    .select()
    .single();

  if (error) return serverError(error, "contacts");
  return NextResponse.json(data, { status: 201 });
}
