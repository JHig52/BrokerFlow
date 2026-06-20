import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { staleCutoffISO } from "@/lib/constants";
import { checkRateLimit, getClientIp, rateLimitedResponse, LIMITS } from "@/lib/rate-limit";

// All pipeline stages in order
const STAGES = [
  "new_lead",
  "site_visit_scheduled",
  "site_visit_done",
  "reservation_fee_paid",
  "cts_signed",
  "loan_financing",
  "rfo",
  "turned_over",
] as const;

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

// GET /api/broker/[token]
// Public — validates the invite token then returns agent's pipeline summary.
// No auth required; the token IS the access credential.
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`broker-token:${ip}`, LIMITS.public);
  if (!rl.ok) return rateLimitedResponse(rl.resetAt);

  const { token } = await params;
  const admin = await createAdminClient();
  const now   = new Date().toISOString();

  // Validate invite
  const { data: invite, error: inviteErr } = await admin
    .from("broker_invites")
    .select("id, agent_user_id, expires_at, revoked, claimed_by")
    .eq("token", token)
    .maybeSingle();

  if (inviteErr || !invite) {
    return NextResponse.json({ error: "Invalid invite link" }, { status: 404 });
  }
  if (invite.revoked || invite.expires_at < now) {
    return NextResponse.json({ error: "This invite link has expired" }, { status: 410 });
  }

  const agentId = invite.agent_user_id;

  // Fetch profile + deals in parallel — independent queries
  const [{ data: profile }, { data: deals }] = await Promise.all([
    admin.from("profiles").select("full_name, phone").eq("id", agentId).maybeSingle(),
    admin.from("deals")
      .select("id, buyer_name, stage, unit_price, developer, project, last_stage_change, created_at")
      .eq("user_id", agentId)
      .order("last_stage_change", { ascending: false }),
  ]);

  if (!deals) {
    return NextResponse.json({ error: "Could not fetch pipeline" }, { status: 500 });
  }

  // Build per-stage summary
  const byStage = STAGES.map((stage) => {
    const stageDeals = deals.filter((d) => d.stage === stage);
    const value      = stageDeals.reduce((sum, d) => sum + (d.unit_price ?? 0), 0);
    return {
      stage,
      label: STAGE_LABELS[stage],
      count: stageDeals.length,
      value, // centavos
    };
  });

  const totalDeals  = deals.length;
  const totalValue  = deals.reduce((sum, d) => sum + (d.unit_price ?? 0), 0);
  const closedDeals = deals.filter((d) => d.stage === "turned_over").length;

  // Stale = not updated in STALE_FOLLOWUP_DAYS+, not yet turned over
  const threeDaysAgo = staleCutoffISO();
  const staleDeals   = deals.filter(
    (d) => d.stage !== "turned_over" && d.last_stage_change < threeDaysAgo
  ).length;

  // Recent deals (last 6 updated)
  const recent = deals.slice(0, 6).map((d) => ({
    id:              d.id,
    buyer_name:      d.buyer_name,
    stage:           d.stage,
    stage_label:     STAGE_LABELS[d.stage] ?? d.stage,
    developer:       d.developer,
    project:         d.project,
    unit_price:      d.unit_price,
    last_stage_change: d.last_stage_change,
    is_stale:        d.stage !== "turned_over" && d.last_stage_change < threeDaysAgo,
  }));

  return NextResponse.json({
    agent: {
      full_name: profile?.full_name ?? "Agent",
      // never expose phone to broker via this public endpoint
    },
    invite: {
      expires_at: invite.expires_at,
      is_claimed: !!invite.claimed_by,
    },
    summary: {
      total_deals:  totalDeals,
      total_value:  totalValue, // centavos
      closed_deals: closedDeals,
      stale_deals:  staleDeals,
    },
    by_stage: byStage,
    recent_deals: recent,
  });
}
