import { NextRequest, NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";
import { checkRateLimit, rateLimitedResponse } from "@/lib/rate-limit";

interface ImportRow {
  developer: string;
  project_name: string;
  unit_type?: string;
  floor_level?: string;
  price?: number;       // PHP (converted to centavos on insert)
  status?: string;
}

const VALID_STATUSES = new Set(["available", "reserved", "sold", "for_lease"]);

// POST /api/inventory/import — batch upsert inventory rows from CSV or Make.com webhook
export async function POST(req: NextRequest) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = checkRateLimit(`inventory-import:${userId}`, { max: 10, windowMs: 60 * 60_000 });
  if (!rl.ok) return rateLimitedResponse(rl.resetAt);

  const body = await req.json().catch(() => null);
  if (!Array.isArray(body) || body.length === 0) {
    return NextResponse.json({ error: "Body must be a non-empty array of inventory rows" }, { status: 400 });
  }
  if (body.length > 500) {
    return NextResponse.json({ error: "Max 500 rows per import" }, { status: 400 });
  }

  const rows: Record<string, unknown>[] = [];
  const errors: string[] = [];

  for (let i = 0; i < body.length; i++) {
    const r = body[i] as ImportRow;
    if (typeof r.developer !== "string" || !r.developer.trim()) {
      errors.push(`Row ${i + 1}: developer is required`);
      continue;
    }
    if (typeof r.project_name !== "string" || !r.project_name.trim()) {
      errors.push(`Row ${i + 1}: project_name is required`);
      continue;
    }

    const row: Record<string, unknown> = {
      developer:    r.developer.trim().slice(0, 200),
      project_name: r.project_name.trim().slice(0, 200),
      unit_type:    typeof r.unit_type   === "string" ? r.unit_type.trim().slice(0, 100)   || null : null,
      floor_level:  typeof r.floor_level === "string" ? r.floor_level.trim().slice(0, 100) || null : null,
      status:       typeof r.status === "string" && VALID_STATUSES.has(r.status) ? r.status : "available",
      last_updated: new Date().toISOString(),
      user_id:      userId,
    };

    if (typeof r.price === "number" && isFinite(r.price) && r.price >= 0) {
      row.price = Math.round(r.price * 100); // PHP → centavos
    }

    rows.push(row);
  }

  if (errors.length > 0) {
    return NextResponse.json({ error: errors.join("; ") }, { status: 400 });
  }

  const admin = await createAdminClient();
  const { data, error } = await admin
    .from("inventory")
    .upsert(rows, { onConflict: "developer,project_name,unit_type,floor_level" })
    .select("id");

  if (error) {
    // Fallback: insert without onConflict if the unique constraint doesn't exist
    const { data: inserted, error: insertErr } = await admin.from("inventory").insert(rows).select("id");
    if (insertErr) return serverError(insertErr, "inventory/import");
    return NextResponse.json({ imported: inserted?.length ?? 0 });
  }

  return NextResponse.json({ imported: data?.length ?? rows.length });
}
