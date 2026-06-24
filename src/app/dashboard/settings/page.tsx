import Link from "next/link";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import BrokerInviteSection from "@/components/settings/BrokerInviteSection";
import LeaveTeamButton from "@/components/settings/LeaveTeamButton";
import ProfileForm from "@/components/settings/ProfileForm";
import SignOutButton from "@/components/settings/SignOutButton";
import UpgradeGate from "@/components/ui/UpgradeGate";
import { getUserPlanId, isFree } from "@/lib/subscription";

async function getProfile(userId: string, googleName?: string) {
  const admin = await createAdminClient();

  // Ensure profile row exists (upsert is safe — ignoreDuplicates won't overwrite existing data)
  await admin.from("profiles").upsert({ id: userId }, { onConflict: "id", ignoreDuplicates: true });

  const { data } = await admin
    .from("profiles")
    .select("full_name, phone")
    .eq("id", userId)
    .maybeSingle();

  // If no name yet but Google gave us one, silently seed it
  if (!data?.full_name && googleName) {
    await admin.from("profiles").update({ full_name: googleName }).eq("id", userId);
    return { full_name: googleName, phone: data?.phone ?? "" };
  }

  return { full_name: data?.full_name ?? "", phone: data?.phone ?? "" };
}

async function getBrokerLinkCount(userId: string): Promise<number> {
  const admin = await createAdminClient();
  const { count } = await admin
    .from("broker_agent_links")
    .select("id", { count: "exact", head: true })
    .eq("broker_user_id", userId);
  return count ?? 0;
}

async function getTeamMembership(userId: string): Promise<{ isMember: boolean; ownerName: string | null }> {
  const admin = await createAdminClient();
  const { data } = await admin
    .from("broker_agent_links")
    .select("broker_user_id")
    .eq("agent_user_id", userId)
    .maybeSingle();

  if (!data) return { isMember: false, ownerName: null };

  const { data: profile } = await admin
    .from("profiles")
    .select("full_name")
    .eq("id", data.broker_user_id)
    .maybeSingle();

  return { isMember: true, ownerName: profile?.full_name ?? "Your team owner" };
}

export default async function SettingsPage() {
  let userId: string;

  let email = "";
  let googleName: string | undefined;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (process.env.NODE_ENV === "development" && process.env.DEV_USER_ID) {
    userId = process.env.DEV_USER_ID;
    // Still read email from the real session if one exists
    email = user?.email ?? user?.user_metadata?.email ?? "";
  } else {
    if (!user) redirect("/auth/otp");
    userId = user.id;
    email  = user.email ?? user.user_metadata?.email ?? "";
    googleName = user.user_metadata?.full_name ?? user.user_metadata?.name;
  }

  const [profile, brokerLinkCount, planId, teamMembership] = await Promise.all([
    getProfile(userId, googleName),
    getBrokerLinkCount(userId),
    getUserPlanId(),
    getTeamMembership(userId),
  ]);
  const free = isFree(planId);

  return (
    <div className="min-h-screen bg-gray-50 pb-24">

      {/* Checkout-style page header */}
      <header className="bg-white border-b border-gray-100 px-5 pt-8 pb-5 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto">
          <p className="text-[10px] font-bold tracking-[0.15em] uppercase text-gray-400 mb-1">BrokerFlow</p>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 leading-none">Settings</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-5 space-y-3">

        {/* Account */}
        <section className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="px-5 pt-4 pb-1">
            <p className="text-[10px] font-bold tracking-[0.15em] uppercase text-gray-400">Account</p>
          </div>
          <div className="px-5 pb-5 pt-3">
            <ProfileForm
              initialName={profile.full_name}
              initialPhone={profile.phone}
              email={email}
            />
          </div>
        </section>

        {/* Nav rows */}
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden divide-y divide-gray-50">

          {/* Billing */}
          <Link
            href="/dashboard/settings/billing"
            className="flex items-center justify-between px-5 py-4 hover:bg-gray-50 active:bg-gray-100 transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 bg-[var(--ds-brand-softer)] rounded-xl flex items-center justify-center shrink-0">
                <svg className="w-4.5 h-4.5 w-[18px] h-[18px] text-[var(--ds-brand)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900">Billing</p>
                <p className="text-xs text-gray-400 mt-0.5">Subscription & payment</p>
              </div>
            </div>
            <svg className="w-4 h-4 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </Link>

          {/* Broker Dashboard */}
          {brokerLinkCount > 0 && (
            <Link
              href="/dashboard/broker"
              className="flex items-center justify-between px-5 py-4 hover:bg-gray-50 active:bg-gray-100 transition-colors"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-9 h-9 bg-emerald-50 rounded-xl flex items-center justify-center shrink-0">
                  <svg className="w-[18px] h-[18px] text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-900">Broker Dashboard</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {brokerLinkCount} agent{brokerLinkCount !== 1 ? "s" : ""} linked
                  </p>
                </div>
              </div>
              <svg className="w-4 h-4 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          )}
        </div>

        {/* Team membership (member view) */}
        {teamMembership.isMember && (
          <section className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <div className="px-5 py-4">
              <p className="text-[10px] font-bold tracking-[0.15em] uppercase text-gray-400 mb-3">Team</p>
              <p className="text-sm text-gray-700 mb-1">
                You are a member of{" "}
                <span className="font-semibold">{teamMembership.ownerName}&apos;s</span> team.
              </p>
              <p className="text-xs text-gray-400 mb-4 leading-relaxed">
                Your deals and contacts remain private. Toggle &quot;Team Visible&quot; on inventory listings to share them with your team.
              </p>
              <LeaveTeamButton />
            </div>
          </section>
        )}

        <SignOutButton />

        {/* Broker Invite */}
        <section className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="px-5 pt-4 pb-1">
            <p className="text-[10px] font-bold tracking-[0.15em] uppercase text-gray-400">Invite My Broker</p>
            <p className="text-xs text-gray-500 mt-1.5 leading-relaxed">
              Share a read-only view of your pipeline. Link expires in 30 days.
            </p>
          </div>
          <div className="px-5 py-4">
            {free ? (
              <UpgradeGate
                feature="Broker Invite Links"
                description="Generate a secure link so your broker can view your pipeline. Available on Solo plan."
              />
            ) : (
              <BrokerInviteSection />
            )}
          </div>
        </section>

<p className="text-center text-xs text-gray-300 pb-2">BrokerFlow PH · v0.7.0</p>
      </div>
    </div>
  );
}
