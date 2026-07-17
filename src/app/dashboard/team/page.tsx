import { redirect } from "next/navigation";
import { resolveUserId } from "@/lib/auth";
import TeamDashboard from "@/components/team/TeamDashboard";

export default async function TeamPage() {
  const userId = await resolveUserId();
  if (!userId) redirect("/auth/otp");
  return <TeamDashboard />;
}
