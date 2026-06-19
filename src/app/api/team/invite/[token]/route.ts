import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

type Params = { params: Promise<{ token: string }> };

// GET /api/team/invite/[token] — validate token, return owner name + expiry
export async function GET(_req: NextRequest, { params }: Params) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { token } = await params;
  const admin = await createAdminClient();

  const { data: invite } = await admin
    .from("team_invites")
    .select("owner_user_id, expires_at")
    .eq("token", token)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (!invite) return NextResponse.json({ error: "Invalid or expired link" }, { status: 404 });

  const { data: profile } = await admin
    .from("profiles")
    .select("full_name")
    .eq("id", invite.owner_user_id)
    .maybeSingle();

  return NextResponse.json({
    ownerName:  profile?.full_name ?? "An agent",
    expires_at: invite.expires_at,
  });
}
