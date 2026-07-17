import { NextRequest, NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";
import { pickProjectFields } from "@/lib/validate";
import { computeAvailability, RESERVING_STAGES, SOLD_STAGE } from "@/lib/inventory/availability";

// GET /api/projects — every project for this agent, with each lot_category's
// availability computed live from linked deals (never a stored counter).
export async function GET() {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = await createAdminClient();

  const { data: projects, error } = await admin
    .from("projects")
    .select("id, developer, name, location, created_at, lot_categories(id, label, property_type, unit_type, lot_area_sqm, price_per_sqm, base_price, total_count)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) return serverError(error, "projects");

  const categoryIds = (projects ?? []).flatMap((p) => p.lot_categories.map((c: { id: string }) => c.id));
  if (categoryIds.length === 0) return NextResponse.json(projects ?? []);

  const { data: dealCounts, error: dealsError } = await admin
    .from("deals")
    .select("lot_category_id, stage")
    .in("lot_category_id", categoryIds)
    .is("deleted_at", null)
    .is("archived_at", null);

  if (dealsError) return serverError(dealsError, "projects");

  const reservedByCategoryId = new Map<string, number>();
  const soldByCategoryId = new Map<string, number>();
  for (const row of dealCounts ?? []) {
    if (!row.lot_category_id) continue;
    if ((RESERVING_STAGES as string[]).includes(row.stage)) {
      reservedByCategoryId.set(row.lot_category_id, (reservedByCategoryId.get(row.lot_category_id) ?? 0) + 1);
    } else if (row.stage === SOLD_STAGE) {
      soldByCategoryId.set(row.lot_category_id, (soldByCategoryId.get(row.lot_category_id) ?? 0) + 1);
    }
  }

  const withAvailability = (projects ?? []).map((p) => ({
    ...p,
    lot_categories: p.lot_categories.map((c: { id: string; total_count: number }) => ({
      ...c,
      ...computeAvailability(
        c.total_count,
        reservedByCategoryId.get(c.id) ?? 0,
        soldByCategoryId.get(c.id) ?? 0
      ),
    })),
  }));

  return NextResponse.json(withAvailability);
}

// POST /api/projects — create a new project
export async function POST(req: NextRequest) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const { fields, error: validationError } = pickProjectFields(body);
  if (validationError) return NextResponse.json({ error: validationError }, { status: 400 });

  const admin = await createAdminClient();
  const { data, error } = await admin
    .from("projects")
    .insert({ ...fields, user_id: userId })
    .select()
    .single();

  if (error) return serverError(error, "projects");
  return NextResponse.json(data, { status: 201 });
}
