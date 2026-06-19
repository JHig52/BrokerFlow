import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import TeamDashboard from "@/components/team/TeamDashboard";

export default async function TeamPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/otp");
  return <TeamDashboard />;
}
