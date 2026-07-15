import Link from "next/link";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import BrokerInviteSection from "@/components/settings/BrokerInviteSection";
import LeaveTeamButton from "@/components/settings/LeaveTeamButton";
import ProfileForm from "@/components/settings/ProfileForm";
import SignOutButton from "@/components/settings/SignOutButton";
import UpgradeGate from "@/components/ui/UpgradeGate";
import PageHeader from "@/components/ui/PageHeader";
import Card from "@/components/ui/Card";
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
    <div className="min-h-screen" style={{ background: "var(--ds-bg-soft)" }}>
      <PageHeader title="Settings" />

      <div className="max-w-2xl mx-auto px-4 py-5 pb-24 space-y-3">

        {/* Account */}
        <Card padding="none" radius="lg">
          <div className="px-5 pt-4 pb-1">
            <p style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--tracking-widest)", color: "var(--ds-text-subtle)" }} className="uppercase">
              Account
            </p>
          </div>
          <div className="px-5 pb-5 pt-3">
            <ProfileForm
              initialName={profile.full_name}
              initialPhone={profile.phone}
              email={email}
            />
          </div>
        </Card>

        {/* Nav rows */}
        <Card padding="none" radius="lg" className="overflow-hidden">

          {/* Billing */}
          <Link
            href="/dashboard/settings/billing"
            className="flex items-center justify-between px-5 py-4 transition-colors"
            style={{ borderBottom: brokerLinkCount > 0 ? "1px solid var(--ds-border)" : undefined }}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: "var(--ds-brand-softer)" }}>
                <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ color: "var(--ds-brand)" }}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-bold" style={{ color: "var(--ds-text-heading)" }}>Billing</p>
                <p className="text-xs mt-0.5" style={{ color: "var(--ds-text-subtle)" }}>Subscription & payment</p>
              </div>
            </div>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ color: "var(--ds-text-subtle)" }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </Link>

          {/* Broker Dashboard */}
          {brokerLinkCount > 0 && (
            <Link
              href="/dashboard/broker"
              className="flex items-center justify-between px-5 py-4 transition-colors"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: "var(--ds-success-bg)" }}>
                  <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ color: "var(--ds-success)" }}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-bold" style={{ color: "var(--ds-text-heading)" }}>Broker Dashboard</p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--ds-text-subtle)" }}>
                    {brokerLinkCount} agent{brokerLinkCount !== 1 ? "s" : ""} linked
                  </p>
                </div>
              </div>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ color: "var(--ds-text-subtle)" }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          )}
        </Card>

        {/* Team membership (member view) */}
        {teamMembership.isMember && (
          <Card padding="none" radius="lg">
            <div className="px-5 py-4">
              <p className="mb-3" style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--tracking-widest)", color: "var(--ds-text-subtle)" }}>
                TEAM
              </p>
              <p className="text-sm mb-1" style={{ color: "var(--ds-text-body)" }}>
                You are a member of{" "}
                <span className="font-semibold" style={{ color: "var(--ds-text-heading)" }}>{teamMembership.ownerName}&apos;s</span> team.
              </p>
              <p className="text-xs mb-4 leading-relaxed" style={{ color: "var(--ds-text-subtle)" }}>
                Your deals and contacts remain private. Toggle &quot;Team Visible&quot; on inventory listings to share them with your team.
              </p>
              <LeaveTeamButton />
            </div>
          </Card>
        )}

        <SignOutButton />

        {/* Broker Invite */}
        <Card padding="none" radius="lg">
          <div className="px-5 pt-4 pb-1">
            <p style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--tracking-widest)", color: "var(--ds-text-subtle)" }} className="uppercase">
              Invite My Broker
            </p>
            <p className="text-xs mt-1.5 leading-relaxed" style={{ color: "var(--ds-text-subtle)" }}>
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
        </Card>

        <p className="text-center text-xs pb-2" style={{ color: "var(--ds-text-subtle)" }}>BrokerFlow · v0.7.0</p>
      </div>
    </div>
  );
}
