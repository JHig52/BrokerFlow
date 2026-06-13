import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";
import { staleCutoffISO } from "@/lib/constants";

const STAGE_LABELS: Record<string, string> = {
  new_lead:               "New Lead",
  site_visit_scheduled:   "Site Visit Scheduled",
  site_visit_done:        "Site Visit Done",
  reservation_fee_paid:   "Reservation Paid",
  cts_signed:             "CTS Signed",
  loan_financing:         "Loan / Financing",
  rfo:                    "RFO",
  turned_over:            "Turned Over",
};

// GET /api/broker/agents
// Returns all agents linked to the authenticated broker, with pipeline summaries.
export async function GET() {
  const brokerId = await resolveUserId();
  if (!brokerId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = await createAdminClient();

  // Get all agent IDs linked to this broker
  const { data: links } = await admin
    .from("broker_agent_links")
    .select("agent_user_id, created_at")
    .eq("broker_user_id", brokerId)
    .order("created_at", { ascending: false });

  if (!links || links.length === 0) return NextResponse.json([]);

  const agentIds = links.map((l) => l.agent_user_id);
  const threeDaysAgo = staleCutoffISO();

  // Fetch profiles + deals for all agents in parallel.
  // Exclude soft-deleted and archived deals (migration 008); fall back if columns missing.
  const dealsQuery = () =>
    admin.from("deals").select("id, user_id, stage, unit_price, last_stage_change").in("user_id", agentIds);

  let dealsResult = await dealsQuery().is("deleted_at", null).is("archived_at", null);

  if (dealsResult.error?.message?.includes("does not exist")) {
    dealsResult = await dealsQuery();
  }

  const [profilesResult] = await Promise.all([
    admin.from("profiles").select("id, full_name").in("id", agentIds),
  ]);

  const profiles = profilesResult.data ?? [];
  const deals    = dealsResult.data ?? [];

  const profileMap = new Map(profiles.map((p) => [p.id, p]));

  const agents = agentIds.map((agentId) => {
    const agentDeals = deals.filter((d) => d.user_id === agentId);
    const profile    = profileMap.get(agentId);

    const totalDeals  = agentDeals.length;
    const totalValue  = agentDeals.reduce((sum, d) => sum + (d.unit_price ?? 0), 0);
    const closedDeals = agentDeals.filter((d) => d.stage === "turned_over").length;
    const staleDeals  = agentDeals.filter(
      (d) => d.stage !== "turned_over" && d.last_stage_change < threeDaysAgo
    ).length;

    // Deal counts per stage
    const byStage = Object.fromEntries(
      Object.keys(STAGE_LABELS).map((stage) => [
        stage,
        agentDeals.filter((d) => d.stage === stage).length,
      ])
    );

    return {
      agent_user_id: agentId,
      full_name:     profile?.full_name ?? "Agent",
      linked_at:     links.find((l) => l.agent_user_id === agentId)?.created_at,
      summary: {
        total_deals:  totalDeals,
        total_value:  totalValue,
        closed_deals: closedDeals,
        stale_deals:  staleDeals,
      },
      by_stage: byStage,
    };
  });

  return NextResponse.json(agents);
}
