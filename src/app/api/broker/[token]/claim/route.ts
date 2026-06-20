import { NextRequest, NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

// POST /api/broker/[token]/claim
// Authenticated brokers call this to permanently link themselves to the agent.
// After claiming, the agent appears in the broker's /dashboard/broker view.
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;

  // Broker must be authenticated
  const brokerId = await resolveUserId();
  if (!brokerId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = await createAdminClient();
  const now   = new Date().toISOString();

  // Validate invite
  const { data: invite } = await admin
    .from("broker_invites")
    .select("id, agent_user_id, expires_at, revoked, claimed_by")
    .eq("token", token)
    .maybeSingle();

  if (!invite) {
    return NextResponse.json({ error: "Invalid invite link" }, { status: 404 });
  }
  if (invite.revoked || invite.expires_at < now) {
    return NextResponse.json({ error: "This invite link has expired" }, { status: 410 });
  }
  if (invite.agent_user_id === brokerId) {
    return NextResponse.json({ error: "You cannot claim your own invite" }, { status: 400 });
  }

  // Mark invite as claimed (idempotent — only updates if not already claimed)
  if (!invite.claimed_by) {
    await admin
      .from("broker_invites")
      .update({ claimed_by: brokerId, claimed_at: now })
      .eq("id", invite.id);
  }

  // Create broker ↔ agent link (ignore duplicate — link may already exist)
  const { error: linkErr } = await admin
    .from("broker_agent_links")
    .upsert(
      { broker_user_id: brokerId, agent_user_id: invite.agent_user_id },
      { onConflict: "broker_user_id,agent_user_id" }
    );

  if (linkErr) {
    return serverError(linkErr, "broker/[token]/claim");
  }

  return NextResponse.json({ ok: true, agent_user_id: invite.agent_user_id });
}
