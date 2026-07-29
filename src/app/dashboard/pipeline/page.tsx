import { createAdminClient } from "@/lib/supabase/server";
import PipelineBoard from "@/components/pipeline/PipelineBoard";
import { applyActiveDealsFilter } from "@/lib/deals/activeDealsFilter";
import { mapDealRow } from "@/lib/deals/mapDealRow";
import { resolveUserId } from "@/lib/auth";
import type { Deal } from "@/types/deals";

/**
 * `loadFailed` distinguishes "the query failed" from "this agent has no deals".
 * Collapsing the two renders a database outage as an empty pipeline, which is
 * the most alarming possible way to lie to an agent about their own book.
 * Commit 6de4e32 fixed this class of bug for inventory and follow-ups; the
 * pipeline was missed.
 */
async function getDeals(): Promise<{ deals: Deal[]; loadFailed: boolean }> {
  const userId = await resolveUserId();
  if (!userId) return { deals: [], loadFailed: false };

  const admin = await createAdminClient();
  const { data, error } = await applyActiveDealsFilter(
    admin
      .from("deals")
      .select("id, stage, buyer_name, project, developer, unit_no, unit_price, updated_at, last_stage_change, contact_id")
      .eq("user_id", userId)
  ).order("updated_at", { ascending: false });

  if (error) {
    console.error("[pipeline] failed to load deals", error);
    return { deals: [], loadFailed: true };
  }

  return { deals: (data ?? []).map(mapDealRow), loadFailed: false };
}

export default async function PipelinePage() {
  const { deals, loadFailed } = await getDeals();
  return (
    <div className="min-h-screen" style={{ background: "var(--ds-bg-soft)" }}>
      <PipelineBoard initialDeals={deals} loadFailed={loadFailed} />
    </div>
  );
}
