import { NextRequest, NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";
import { checkRateLimit, getClientIp, rateLimitedResponse, LIMITS } from "@/lib/rate-limit";

type Params = { params: Promise<{ token: string }> };

// POST /api/team/invite/[token]/join — join a team via invite token
export async function POST(req: NextRequest, { params }: Params) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const ip = getClientIp(req);
  const rl = checkRateLimit(`team-join:${ip}:${userId}`, { max: 20, windowMs: 10 * 60_000 });
  if (!rl.ok) return rateLimitedResponse(rl.resetAt);

  const { token } = await params;
  const admin = await createAdminClient();

  const { data: invite } = await admin
    .from("team_invites")
    .select("owner_user_id")
    .eq("token", token)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (!invite) return NextResponse.json({ error: "Invalid or expired link" }, { status: 404 });

  if (invite.owner_user_id === userId) {
    return NextResponse.json({ error: "You cannot join your own team" }, { status: 400 });
  }

  // One team at a time: leave existing team first
  const { data: existingLink } = await admin
    .from("broker_agent_links")
    .select("broker_user_id")
    .eq("agent_user_id", userId)
    .maybeSingle();

  if (existingLink) {
    if (existingLink.broker_user_id === invite.owner_user_id) {
      // Already in this team
      return NextResponse.json({ ok: true });
    }
    await admin.from("inventory").update({ team_visible: false }).eq("user_id", userId);
    await admin
      .from("broker_agent_links")
      .delete()
      .eq("agent_user_id", userId)
      .eq("broker_user_id", existingLink.broker_user_id);
  }

  const { error } = await admin
    .from("broker_agent_links")
    .insert({ broker_user_id: invite.owner_user_id, agent_user_id: userId });

  if (error) {
    if (error.code === "23505") return NextResponse.json({ ok: true });
    return serverError(error, "team/invite/[token]/join");
  }

  return NextResponse.json({ ok: true });
}
