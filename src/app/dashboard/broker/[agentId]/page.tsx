import { notFound, redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";
import { staleCutoffISO } from "@/lib/constants";
import BrokerView, { type BrokerPayload } from "@/app/broker/[token]/BrokerView";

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

interface DealRow {
  id: string;
  buyer_name: string;
  stage: string;
  unit_price: number | null;
  developer: string | null;
  project: string | null;
  last_stage_change: string;
  created_at: string;
}

// Module-level helper keeps impure date calls out of the component render body.
function buildPayload(fullName: string, deals: DealRow[]): BrokerPayload {
  const staleCutoff = staleCutoffISO();
  const isStale = (d: DealRow) =>
    d.stage !== "turned_over" && d.last_stage_change < staleCutoff;

  return {
    token: "", // not needed for authenticated broker view — claim flow is already done
    agent: { full_name: fullName },
    invite: {
      expires_at: new Date(Date.now() + 30 * 86400000).toISOString(), // not shown here
      is_claimed: true,
    },
    summary: {
      total_deals:  deals.length,
      total_value:  deals.reduce((s, d) => s + (d.unit_price ?? 0), 0),
      closed_deals: deals.filter((d) => d.stage === "turned_over").length,
      stale_deals:  deals.filter(isStale).length,
    },
    by_stage: STAGES.map((stage) => {
      const sd = deals.filter((d) => d.stage === stage);
      return {
        stage,
        label: STAGE_LABELS[stage],
        count: sd.length,
        value: sd.reduce((s, d) => s + (d.unit_price ?? 0), 0),
      };
    }),
    recent_deals: deals.slice(0, 8).map((d) => ({
      id:                d.id,
      buyer_name:        d.buyer_name,
      stage:             d.stage,
      stage_label:       STAGE_LABELS[d.stage] ?? d.stage,
      developer:         d.developer,
      project:           d.project,
      unit_price:        d.unit_price,
      last_stage_change: d.last_stage_change,
      is_stale:          isStale(d),
    })),
  };
}

export default async function BrokerAgentDetailPage({
  params,
}: {
  params: Promise<{ agentId: string }>;
}) {
  const { agentId } = await params;

  // Resolve authenticated broker
  const brokerId = await resolveUserId();
  if (!brokerId) redirect("/auth/otp");

  const admin = await createAdminClient();

  // Verify this broker has a link to the requested agent
  const { data: link } = await admin
    .from("broker_agent_links")
    .select("id")
    .eq("broker_user_id", brokerId)
    .eq("agent_user_id", agentId)
    .maybeSingle();

  if (!link) notFound();

  // Fetch agent profile + deals (using admin client — broker auth already verified above)
  const [profileRes, dealsRes] = await Promise.all([
    admin.from("profiles").select("full_name").eq("id", agentId).maybeSingle(),
    admin
      .from("deals")
      .select("id, buyer_name, stage, unit_price, developer, project, last_stage_change, created_at")
      .eq("user_id", agentId)
      .order("last_stage_change", { ascending: false }),
  ]);

  const data = buildPayload(
    profileRes.data?.full_name ?? "Agent",
    (dealsRes.data ?? []) as DealRow[]
  );

  return <BrokerView data={data} isAuthenticated />;
}
