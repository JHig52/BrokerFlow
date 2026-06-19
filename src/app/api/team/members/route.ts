import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

// GET /api/team/members — returns team context for the current user
export async function GET() {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = await createAdminClient();

  const { data: memberLinks } = await admin
    .from("broker_agent_links")
    .select("agent_user_id, created_at")
    .eq("broker_user_id", userId)
    .order("created_at", { ascending: false });

  const isOwner = (memberLinks?.length ?? 0) > 0;

  const { data: ownerLink } = await admin
    .from("broker_agent_links")
    .select("broker_user_id")
    .eq("agent_user_id", userId)
    .maybeSingle();

  let ownerName: string | null = null;
  if (ownerLink) {
    const { data: ownerProfile } = await admin
      .from("profiles")
      .select("full_name")
      .eq("id", ownerLink.broker_user_id)
      .maybeSingle();
    ownerName = ownerProfile?.full_name ?? "Your team owner";
  }

  let members: { id: string; full_name: string; joined_at: string; active_deals: number }[] = [];
  if (isOwner && memberLinks) {
    const memberIds = memberLinks.map((l: { agent_user_id: string }) => l.agent_user_id);

    const [profilesResult, dealsResult] = await Promise.all([
      admin.from("profiles").select("id, full_name").in("id", memberIds),
      admin
        .from("deals")
        .select("id, user_id")
        .in("user_id", memberIds)
        .neq("stage", "turned_over")
        .is("deleted_at", null)
        .is("archived_at", null),
    ]);

    const profileMap = new Map(
      (profilesResult.data ?? []).map((p: { id: string; full_name: string }) => [p.id, p.full_name])
    );
    const dealCountMap = new Map<string, number>();
    for (const d of dealsResult.data ?? []) {
      dealCountMap.set(d.user_id, (dealCountMap.get(d.user_id) ?? 0) + 1);
    }

    members = memberLinks.map((l: { agent_user_id: string; created_at: string }) => ({
      id:           l.agent_user_id,
      full_name:    profileMap.get(l.agent_user_id) ?? "Agent",
      joined_at:    l.created_at,
      active_deals: dealCountMap.get(l.agent_user_id) ?? 0,
    }));
  }

  return NextResponse.json({
    isOwner,
    isMember:      !!ownerLink,
    ownerName,
    members,
    currentUserId: userId,
  });
}

// DELETE /api/team/members?memberId=xxx — owner removes a member
export async function DELETE(req: NextRequest) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const memberId = req.nextUrl.searchParams.get("memberId");
  if (!memberId) return NextResponse.json({ error: "memberId required" }, { status: 400 });

  const admin = await createAdminClient();

  const { data: link } = await admin
    .from("broker_agent_links")
    .select("id")
    .eq("broker_user_id", userId)
    .eq("agent_user_id", memberId)
    .maybeSingle();

  if (!link) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await admin.from("inventory").update({ team_visible: false }).eq("user_id", memberId);
  await admin.from("broker_agent_links").delete().eq("id", link.id);

  return new NextResponse(null, { status: 204 });
}
