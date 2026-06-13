import { createAdminClient, createClient } from "@/lib/supabase/server";
import BrokerDashboard from "@/components/broker/BrokerDashboard";

async function getPlanId(): Promise<string | null> {
  let userId: string | null = null;
  if (process.env.NODE_ENV === "development" && process.env.DEV_USER_ID) {
    userId = process.env.DEV_USER_ID;
  } else {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    userId = user?.id ?? null;
  }
  if (!userId) return null;

  const admin = await createAdminClient();
  const { data } = await admin
    .from("subscriptions")
    .select("plan_id")
    .eq("user_id", userId)
    .in("status", ["active", "paused"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return data?.plan_id ?? null;
}

export default async function BrokerPage() {
  const planId = await getPlanId();
  const isTeamPlan = planId === "team" || planId === "brokerage";
  return <BrokerDashboard isTeamPlan={isTeamPlan} />;
}
