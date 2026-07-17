import { NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

export async function POST() {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = await createAdminClient();
  const { error } = await admin
    .from("profiles")
    .update({ beta_welcome_seen: true })
    .eq("id", userId);

  if (error) return serverError(error, "auth/welcome-seen");

  return NextResponse.json({ ok: true });
}
