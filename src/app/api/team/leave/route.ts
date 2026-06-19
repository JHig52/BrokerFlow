import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

// DELETE /api/team/leave — leave current team, revert inventory to private
export async function DELETE() {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = await createAdminClient();

  await admin.from("inventory").update({ team_visible: false }).eq("user_id", userId);
  await admin.from("broker_agent_links").delete().eq("agent_user_id", userId);

  return new NextResponse(null, { status: 204 });
}
