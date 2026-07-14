import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

export async function GET() {
  if (process.env.NEXT_PUBLIC_FREE_BETA_MODE !== "true") {
    return NextResponse.json({ showWelcome: false });
  }

  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ showWelcome: false });

  const admin = await createAdminClient();
  const { data } = await admin
    .from("profiles")
    .select("beta_welcome_seen")
    .eq("id", userId)
    .single();

  return NextResponse.json({ showWelcome: data?.beta_welcome_seen !== true });
}
