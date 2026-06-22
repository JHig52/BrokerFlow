import { createAdminClient, createClient } from "@/lib/supabase/server";
import PipelineBoard from "@/components/pipeline/PipelineBoard";
import type { Deal, StageId } from "@/types/deals";
import { getUserPlanId, isFree } from "@/lib/subscription";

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
  const { data, error } = await admin
    .from("deals")
    .select("id, stage, buyer_name, project, developer, unit_no, unit_price, updated_at, last_stage_change")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error || !data) return [];

  return data.map((row) => ({
    id:              row.id,
    stage:           row.stage as StageId,
    clientName:      row.buyer_name,
    property:        [row.unit_no, row.project].filter(Boolean).join(" · "),
    developer:       row.developer ?? "",
    unitPrice:       row.unit_price ? Number(row.unit_price) / 100 : undefined,
    lastStageChange: row.last_stage_change ?? row.updated_at ?? new Date().toISOString(),
  }));
}

export default async function PipelinePage() {
  const [deals, planId] = await Promise.all([getDeals(), getUserPlanId()]);
  const free = isFree(planId);
  return (
    <div className="min-h-screen bg-gray-50">
      <PipelineBoard
        initialDeals={deals}
        isFree={free}
      />
    </div>
  );
}
