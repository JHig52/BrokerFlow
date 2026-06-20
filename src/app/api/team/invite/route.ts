import { NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

const baseUrl = () => process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

// GET — return current invite (or null if none / expired)
export async function GET() {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = await createAdminClient();
  const { data } = await admin
    .from("team_invites")
    .select("token, expires_at, created_at")
    .eq("owner_user_id", userId)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (!data) return NextResponse.json(null);
  return NextResponse.json({ ...data, link: `${baseUrl()}/team/join/${data.token}` });
}

// POST — generate a new invite (revokes old one first)
export async function POST() {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = await createAdminClient();

  // Ensure profile row exists before the foreign key reference
  await admin.from("profiles").upsert({ id: userId }, { onConflict: "id", ignoreDuplicates: true });

  // Delete any existing invite then insert a fresh one
  await admin.from("team_invites").delete().eq("owner_user_id", userId);

  const { data, error } = await admin
    .from("team_invites")
    .insert({ owner_user_id: userId })
    .select("token, expires_at, created_at")
    .single();

  if (error || !data) {
    return serverError(error ?? new Error("Failed to create invite"), "team/invite");
  }

  return NextResponse.json({ ...data, link: `${baseUrl()}/team/join/${data.token}` });
}

// DELETE — revoke the current invite
export async function DELETE() {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = await createAdminClient();
  await admin.from("team_invites").delete().eq("owner_user_id", userId);
  return NextResponse.json({ ok: true });
}
