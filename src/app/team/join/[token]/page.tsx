import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import JoinTeamClient from "./JoinTeamClient";

export default async function JoinTeamPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/auth/otp?redirect=/team/join/${token}`);
  }

  return <JoinTeamClient token={token} />;
}
