import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";
import { pickInventoryFields, sanitizeSearchTerm } from "@/lib/validate";

const PAGE_SIZE = 20;

// GET /api/inventory?developer=&unit_type=&status=&q=&page=0
// Inventory is intentionally shared across all authenticated users
// (see migration 004 RLS: "Authenticated read inventory").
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

  const buildQuery = (select: string) => {
    let q2 = admin
      .from("inventory")
      .select(select, { count: "exact" })
      .order("last_updated", { ascending: false })
      .range(from, to);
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
    // property type fields (migration 011)
    "property_type", "tower", "unit_area_sqm", "price_per_sqm",
    "turnover_quarter", "turnover_year", "parking_slots", "view", "balcony",
    "lot_area_sqm", "floor_area_sqm", "bedrooms", "bathrooms", "storeys",
    "road_frontage", "corner_lot", "total_floor_area", "num_floors", "usage",
  ].join(", ");

  let { data, count, error } = await buildQuery(COLUMNS);

  // Fallback: photo_urls / property_type columns not yet migrated
  if (error?.message?.includes("does not exist")) {
    ({ data, count, error } = await buildQuery(
      "id, developer, project_name, unit_type, floor_level, price, status, notes, source, last_updated, created_at"
    ));
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({
    data:     data ?? [],
    total:    count ?? 0,
    page,
    pageSize: PAGE_SIZE,
    hasMore:  (count ?? 0) > (page + 1) * PAGE_SIZE,
  });
}

// POST /api/inventory — add a new inventory item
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

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
