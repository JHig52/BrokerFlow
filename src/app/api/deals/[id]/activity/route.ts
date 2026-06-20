import { NextRequest, NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

// POST /api/deals/[id]/activity
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: dealId } = await params;
  const body = await req.json().catch(() => null);
  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Request body must be a JSON object" }, { status: 400 });
  }
  const { type, text, by_name } = body as Record<string, unknown>;
  if (typeof type !== "string" || type.length === 0 || type.length > 50) {
    return NextResponse.json({ error: "type is required" }, { status: 400 });
  }
  if (typeof text !== "string" || text.trim().length === 0 || text.length > 5000) {
    return NextResponse.json({ error: "text is required" }, { status: 400 });
  }

  const admin = await createAdminClient();

  // The admin client bypasses RLS — verify the deal belongs to this user
  // so activity can't be attached to someone else's deal.
  const { data: deal } = await admin
    .from("deals")
    .select("id")
    .eq("id", dealId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!deal) return NextResponse.json({ error: "Deal not found" }, { status: 404 });

  const { data, error } = await admin
    .from("deal_activity")
    .insert({
      deal_id: dealId,
      user_id: userId,
      type,
      text: text.trim(),
      by_name: typeof by_name === "string" && by_name ? by_name.slice(0, 100) : "You",
    })
    .select()
    .single();

  if (error) return serverError(error, "deals/[id]/activity");
  return NextResponse.json(data, { status: 201 });
}
