import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import BrokerView, { type BrokerPayload } from "./BrokerView";

// Fetch at render time — this is a public server component (no caching so data is fresh)
export const dynamic = "force-dynamic";

async function fetchBrokerData(token: string): Promise<BrokerPayload | null> {
  const admin = await createAdminClient();
  const now   = new Date().toISOString();

  const { data: invite } = await admin
    .from("broker_invites")
    .select("id, agent_user_id, expires_at, revoked, claimed_by")
    .eq("token", token)
    .maybeSingle();

  if (!invite || invite.revoked || invite.expires_at < now) return null;

  const agentId = invite.agent_user_id;

  const dealsBaseQuery = () =>
    admin
      .from("deals")
      .select("id, buyer_name, stage, unit_price, developer, project, last_stage_change, created_at")
      .eq("user_id", agentId)
      .order("last_stage_change", { ascending: false });

  let dealsRes = await dealsBaseQuery().is("deleted_at", null).is("archived_at", null);
  if (dealsRes.error?.message?.includes("does not exist")) {
    dealsRes = await dealsBaseQuery();
  }

  const [profileRes] = await Promise.all([
    admin.from("profiles").select("full_name").eq("id", agentId).maybeSingle(),
  ]);

  const profile = profileRes.data;
  const deals   = dealsRes.data ?? [];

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

  const STAGES = Object.keys(STAGE_LABELS);
  const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();

  const byStage = STAGES.map((stage) => {
    const sd = deals.filter((d) => d.stage === stage);
    return {
      stage,
      label: STAGE_LABELS[stage],
      count: sd.length,
      value: sd.reduce((s, d) => s + (d.unit_price ?? 0), 0),
    };
  });

  return {
    token,
    agent: { full_name: profile?.full_name ?? "Agent" },
    invite: { expires_at: invite.expires_at, is_claimed: !!invite.claimed_by },
    summary: {
      total_deals:  deals.length,
      total_value:  deals.reduce((s, d) => s + (d.unit_price ?? 0), 0),
      closed_deals: deals.filter((d) => d.stage === "turned_over").length,
      stale_deals:  deals.filter(
        (d) => d.stage !== "turned_over" && d.last_stage_change < threeDaysAgo
      ).length,
    },
    by_stage: byStage,
    recent_deals: deals.slice(0, 8).map((d) => ({
      id:               d.id,
      buyer_name:       d.buyer_name,
      stage:            d.stage,
      stage_label:      STAGE_LABELS[d.stage] ?? d.stage,
      developer:        d.developer,
      project:          d.project,
      unit_price:       d.unit_price,
      last_stage_change: d.last_stage_change,
      is_stale: d.stage !== "turned_over" && d.last_stage_change < threeDaysAgo,
    })),
  };
}

export default async function BrokerTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const data = await fetchBrokerData(token);

  if (!data) notFound();

  return <BrokerView data={data} />;
}
