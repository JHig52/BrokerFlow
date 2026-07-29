import { createAdminClient, createClient } from "@/lib/supabase/server";
import PipelineBoard from "@/components/pipeline/PipelineBoard";
import { applyActiveDealsFilter } from "@/lib/deals/activeDealsFilter";
import { mapDealRow } from "@/lib/deals/mapDealRow";
import type { Deal } from "@/types/deals";

async function getDeals(): Promise<Deal[]> {
  let userId: string | null = null;

  if (process.env.NODE_ENV === "development" && process.env.DEV_USER_ID) {
    userId = process.env.DEV_USER_ID;
  } else {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    userId = user?.id ?? null;
  }

  if (!userId) return [];

  const admin = await createAdminClient();
  const { data, error } = await applyActiveDealsFilter(
    admin
      .from("deals")
      .select("id, stage, buyer_name, project, developer, unit_no, unit_price, updated_at, last_stage_change, contact_id")
      .eq("user_id", userId)
  ).order("updated_at", { ascending: false });

  if (error || !data) return [];

  return data.map(mapDealRow);
}

export default async function PipelinePage() {
  const deals = await getDeals();
  return (
    <div className="min-h-screen" style={{ background: "var(--ds-bg-soft)" }}>
      <PipelineBoard initialDeals={deals} />
    </div>
  );
}
