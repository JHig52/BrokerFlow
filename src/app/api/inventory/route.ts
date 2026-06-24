import { NextRequest, NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";
import { pickInventoryFields, sanitizeSearchTerm } from "@/lib/validate";
import { checkRateLimit, getClientIp, rateLimitedResponse, LIMITS } from "@/lib/rate-limit";

const PAGE_SIZE = 20;

// GET /api/inventory?developer=&unit_type=&status=&q=&page=0
// Returns caller's own inventory plus team-visible inventory from linked agents.
export async function GET(req: NextRequest) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = req.nextUrl;
  const developer  = searchParams.get("developer");
  const unitType   = searchParams.get("unit_type");
  const status     = searchParams.get("status");
  const q          = searchParams.get("q");
  const page       = Math.max(0, parseInt(searchParams.get("page") ?? "0", 10) || 0);

  const from = page * PAGE_SIZE;
  const to   = from + PAGE_SIZE - 1;

  const admin = await createAdminClient();

  // IDs of agents this user leads as Team Owner
  const { data: memberLinks } = await admin
    .from("broker_agent_links")
    .select("agent_user_id")
    .eq("broker_user_id", userId);
  const memberIds = (memberLinks ?? []).map((l: { agent_user_id: string }) => l.agent_user_id);

  // ID of this user's Team Owner (if they are a member)
  const { data: ownerLink } = await admin
    .from("broker_agent_links")
    .select("broker_user_id")
    .eq("agent_user_id", userId)
    .maybeSingle();
  const ownerId = ownerLink?.broker_user_id ?? null;

  // All user_ids whose team_visible inventory this user can see
  const teamVisibleOwners = [
    ...memberIds,
    ...(ownerId ? [ownerId] : []),
  ];

  const buildQuery = (select: string) => {
    let q2 = admin
      .from("inventory")
      .select(select, { count: "exact" })
      .order("last_updated", { ascending: false })
      .range(from, to);

    if (teamVisibleOwners.length > 0) {
      q2 = q2.or(
        `user_id.eq.${userId},and(team_visible.eq.true,user_id.in.(${teamVisibleOwners.join(",")}))`
      );
    } else {
      q2 = q2.eq("user_id", userId);
    }

    if (developer) q2 = q2.eq("developer", developer);
    if (unitType)  q2 = q2.eq("unit_type", unitType);
    if (status)    q2 = q2.eq("status", status);
    if (q) {
      const safe = sanitizeSearchTerm(q);
      if (safe) q2 = q2.or(`developer.ilike.%${safe}%,project_name.ilike.%${safe}%`);
    }
    return q2;
  };

  const COLUMNS = [
    "id", "developer", "project_name", "unit_type", "floor_level",
    "price", "status", "notes", "photo_urls", "source", "last_updated", "created_at",
    "user_id", "team_visible",
    // property type fields (migration 011)
    "property_type", "tower", "unit_area_sqm", "price_per_sqm",
    "turnover_quarter", "turnover_year", "parking_slots", "view", "balcony",
    "lot_area_sqm", "floor_area_sqm", "bedrooms", "bathrooms", "storeys",
    "road_frontage", "corner_lot", "total_floor_area", "num_floors", "usage",
  ].join(", ");

  let { data, count, error } = await buildQuery(COLUMNS);

  // Fallback: photo_urls / property_type / user_id columns not yet migrated
  if (error?.message?.includes("does not exist")) {
    ({ data, count, error } = await buildQuery(
      "id, developer, project_name, unit_type, floor_level, price, status, notes, source, last_updated, created_at, user_id, team_visible"
    ));
  }

  if (error) return serverError(error, "inventory");

  return NextResponse.json({
    data:     data ?? [],
    total:    count ?? 0,
    page,
    pageSize: PAGE_SIZE,
    hasMore:  (count ?? 0) > (page + 1) * PAGE_SIZE,
  });
}

// POST /api/inventory — add a new inventory item (sets user_id automatically)
export async function POST(req: NextRequest) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const { fields, error: validationError } = pickInventoryFields(body);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const admin2 = await createAdminClient();

  const tryInsert = async (insertFields: Record<string, unknown>) =>
    admin2
      .from("inventory")
      .insert({
        ...insertFields,
        user_id:      userId,
        added_by:     userId,
        status:       insertFields.status ?? "available",
        source:       "manual",
        last_updated: new Date().toISOString(),
      })
      .select()
      .single();

  let { data, error } = await tryInsert(fields);

  // Fallback: photo_urls column not migrated yet — retry without it
  if (error?.message?.includes("does not exist")) {
    const safeFields = { ...fields };
    delete (safeFields as Record<string, unknown>).photo_urls;
    ({ data, error } = await tryInsert(safeFields));
  }

  if (error) return serverError(error, "inventory");
  return NextResponse.json(data, { status: 201 });
}

// PATCH /api/inventory — mark all items as verified today
export async function PATCH(req: NextRequest) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = checkRateLimit(`inventory:patch:${getClientIp(req)}:${userId}`, LIMITS.general);
  if (!rl.ok) return rateLimitedResponse(rl.resetAt);

  const admin = await createAdminClient();
  const { error } = await admin
    .from("inventory")
    .update({ last_updated: new Date().toISOString() })
    .eq("user_id", userId)
    .is("deleted_at", null);

  if (error) return serverError(error, "inventory");
  return NextResponse.json({ ok: true });
}
