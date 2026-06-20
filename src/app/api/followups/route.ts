import { NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";
import { staleCutoffISO } from "@/lib/constants";

// GET /api/followups
// Priority order:
//   1. Deals with an overdue next_action_date (from interactions table, migration 013)
//   2. Stale deals (last_stage_change > 3 days, no future next_action set)
// Both: stage ≠ turned_over AND snoozed_until IS NULL or passed
export async function GET() {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const cutoff = staleCutoffISO();
  const now    = new Date().toISOString();
  const today  = new Date().toISOString().slice(0, 10); // YYYY-MM-DD

  const admin = await createAdminClient();

  const DEAL_SELECT = "id, buyer_name, stage, last_stage_change, developer, project, snoozed_until";

  // ── Try to get deals with overdue next_action_date from interactions ──────
  const overdueDeals: Record<string, unknown>[] = [];
  try {
    const { data: interactions } = await admin
      .from("interactions")
      .select(`deal_id, next_action, next_action_date, deals!inner(${DEAL_SELECT}, deleted_at, archived_at)`)
      .eq("user_id", userId)
      .lte("next_action_date", today)
      .not("next_action_date", "is", null)
      .order("next_action_date", { ascending: true });

    if (interactions) {
      const seen = new Set<string>();
      for (const row of interactions) {
        const deal = row.deals as unknown as Record<string, unknown> | null;
        if (!deal) continue;
        const id = deal.id as string;
        if (seen.has(id)) continue;
        if (deal.stage === "turned_over") continue;
        if (deal.deleted_at) continue;
        if (deal.archived_at) continue;
        if (deal.snoozed_until && (deal.snoozed_until as string) > now) continue;
        seen.add(id);
        overdueDeals.push({
          ...deal,
          next_action:      row.next_action,
          next_action_date: row.next_action_date,
          reason:           "next_action",
        });
      }
    }
  } catch {
    // interactions table not yet migrated — skip
  }

  // ── Get deal IDs that already have a future next_action (to exclude from stale list) ──
  const excludeIds = new Set(overdueDeals.map((d) => d.id as string));
  try {
    const { data: futureActions } = await admin
      .from("interactions")
      .select("deal_id")
      .eq("user_id", userId)
      .gt("next_action_date", today)
      .not("next_action_date", "is", null);
    if (futureActions) {
      futureActions.forEach((r) => excludeIds.add(r.deal_id as string));
    }
  } catch { /* interactions table not yet available */ }

  // ── Stale deals (existing behaviour) ─────────────────────────────────────
  const buildStaleQuery = () =>
    admin
      .from("deals")
      .select(DEAL_SELECT)
      .eq("user_id", userId)
      .neq("stage", "turned_over")
      .lt("last_stage_change", cutoff)
      .or(`snoozed_until.is.null,snoozed_until.lt.${now}`)
      .order("last_stage_change", { ascending: true });

  let { data: staleDeals, error } = await buildStaleQuery()
    .is("deleted_at", null)
    .is("archived_at", null);

  if (error?.message?.includes("does not exist")) {
    ({ data: staleDeals, error } = await buildStaleQuery());
  }

  if (error) return serverError(error, "followups");

  // Filter out deals already in overdueDeals or that have a future next_action
  const staleOnly = (staleDeals ?? [])
    .filter((d) => !excludeIds.has(d.id))
    .map((d) => ({ ...d, reason: "stale" }));

  return NextResponse.json([...overdueDeals, ...staleOnly]);
}
