"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import FollowUpDrawer from "./FollowUpDrawer";
import { useDashboardData } from "@/components/providers/DashboardDataProvider";

function NavItem({
  href,
  active,
  icon,
  children,
  badge,
}: {
  href?: string;
  active: boolean;
  icon: React.ReactNode;
  children: React.ReactNode;
  badge?: number;
}) {
  const cls = [
    "flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm transition-colors",
    active
      ? "font-semibold"
      : "font-medium",
  ].join(" ");

  const activeStyle = active
    ? { background: "var(--ds-brand-softer)", color: "var(--ds-brand)" }
    : undefined;

  const inner = (
    <>
      <span className="shrink-0" style={active ? { color: "var(--ds-brand)" } : { color: "var(--ds-text-subtle)" }}>
        {icon}
      </span>
      <span className="flex-1" style={active ? { color: "var(--ds-brand)" } : { color: "var(--ds-text-body)" }}>
        {children}
      </span>
      {badge != null && badge > 0 && (
        <span
          className="shrink-0 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full text-white text-[10px] font-bold leading-none"
          style={{ background: "#EF4444" }}
        >
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={cls}
        style={activeStyle}
        onMouseEnter={(e) => {
          if (!active) e.currentTarget.style.background = "var(--ds-bg-medium)";
        }}
        onMouseLeave={(e) => {
          if (!active) e.currentTarget.style.background = "";
        }}
      >
        {inner}
      </Link>
    );
  }
  return (
    <div
      className={cls}
      style={activeStyle}
      onMouseEnter={(e) => {
        if (!active) (e.currentTarget as HTMLElement).style.background = "var(--ds-bg-medium)";
      }}
      onMouseLeave={(e) => {
        if (!active) (e.currentTarget as HTMLElement).style.background = "";
      }}
    >
      {inner}
    </div>
  );
}

export default function SideNav() {
  const pathname = usePathname();
  const { followUps, isFree, loadingBell, removeFollowUp } = useDashboardData();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const count       = followUps.length;
  const onPipeline  = pathname.startsWith("/dashboard/pipeline") || pathname.startsWith("/dashboard/deals");
  const onContacts  = pathname.startsWith("/dashboard/contacts");
  const onInventory = pathname.startsWith("/dashboard/inventory");
  const onTeam      = pathname.startsWith("/dashboard/team");
  const onSettings  = pathname.startsWith("/dashboard/settings") || pathname.startsWith("/dashboard/broker");

  const pipelineIcon = (active: boolean) => (
    <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={active ? 2.5 : 1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 0v10m0-10a2 2 0 012 2h2a2 2 0 012-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
    </svg>
  );

  const contactsIcon = (active: boolean) => (
    <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={active ? 2.5 : 1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
    </svg>
  );

  const inventoryIcon = (active: boolean) => (
    <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={active ? 2.5 : 1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
    </svg>
  );

  const teamIcon = (active: boolean) => (
    <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={active ? 2.5 : 1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
    </svg>
  );

  const bellIcon = (active: boolean) => (
    <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={active ? 2.5 : 1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
    </svg>
  );

  const settingsIcon = (active: boolean) => (
    <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={active ? 2.5 : 1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );

  return (
    <>
      <FollowUpDrawer
        open={drawerOpen}
        followUps={followUps}
        onClose={() => setDrawerOpen(false)}
        onSnooze={removeFollowUp}
        isFree={isFree}
      />

      <nav
        className="hidden lg:flex flex-col fixed left-0 top-0 bottom-0 w-56 z-20"
        style={{
          background: "var(--ds-bg)",
          borderRight: "1px solid var(--ds-border)",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
      >
        {/* Brand mark */}
        <div className="px-5 pt-6 pb-5">
          <Link href="/dashboard/pipeline" className="flex items-center gap-2.5 no-underline">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
              style={{
                background: "linear-gradient(135deg, var(--ds-brand) 0%, var(--ds-brand-strong) 100%)",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              <span className="text-white font-black text-xs leading-none tracking-tight">BF</span>
            </div>
            <div className="min-w-0">
              <p className="font-bold text-[13px] leading-none tracking-tight" style={{ color: "var(--ds-text-heading)" }}>
                BrokerFlow
              </p>
              <p className="text-[10px] mt-0.5 leading-none" style={{ color: "var(--ds-text-subtle)" }}>
                Real Estate Pipeline
              </p>
            </div>
          </Link>
        </div>

        <div className="h-px mx-4" style={{ background: "var(--ds-border)" }} />

        {/* Navigation */}
        <div className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          <NavItem href="/dashboard/pipeline" active={onPipeline} icon={pipelineIcon(onPipeline)}>
            Pipeline
          </NavItem>

          <NavItem href="/dashboard/contacts" active={onContacts} icon={contactsIcon(onContacts)}>
            Contacts
          </NavItem>

          <NavItem href="/dashboard/inventory" active={onInventory} icon={inventoryIcon(onInventory)}>
            Inventory
          </NavItem>

          <NavItem href="/dashboard/team" active={onTeam} icon={teamIcon(onTeam)}>
            Team
          </NavItem>

          <button
            onClick={() => setDrawerOpen(true)}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm transition-colors text-left font-medium"
            style={
              drawerOpen
                ? { background: "var(--ds-brand-softer)", color: "var(--ds-brand)" }
                : !loadingBell && count > 0
                ? { color: "#D97706" }
                : { color: "var(--ds-text-body)" }
            }
            onMouseEnter={(e) => {
              if (!drawerOpen) e.currentTarget.style.background = "var(--ds-bg-medium)";
            }}
            onMouseLeave={(e) => {
              if (!drawerOpen) e.currentTarget.style.background = "";
            }}
          >
            <span
              className="shrink-0"
              style={{
                color: drawerOpen
                  ? "var(--ds-brand)"
                  : !loadingBell && count > 0
                  ? "#D97706"
                  : "var(--ds-text-subtle)",
              }}
            >
              {bellIcon(drawerOpen)}
            </span>
            <span className="flex-1">Follow-ups</span>
            {!loadingBell && count > 0 && (
              <span
                className="shrink-0 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full text-white text-[10px] font-bold leading-none"
                style={{ background: "#EF4444" }}
              >
                {count > 99 ? "99+" : count}
              </span>
            )}
          </button>

          <NavItem href="/dashboard/settings" active={onSettings} icon={settingsIcon(onSettings)}>
            Settings
          </NavItem>
        </div>

        <div className="h-px mx-4" style={{ background: "var(--ds-border)" }} />

        {/* Plan badge */}
        {isFree && (
          <div className="px-4 py-4">
            <div
              className="rounded-xl px-3.5 py-3"
              style={{
                background: "var(--ds-brand-softer)",
                border: "1px solid var(--ds-brand-medium)",
              }}
            >
              <p className="text-xs font-bold leading-none" style={{ color: "var(--ds-brand)" }}>
                Free plan
              </p>
              <p className="text-[11px] mt-1 leading-relaxed" style={{ color: "var(--ds-text-body)" }}>
                Upgrade for unlimited deals
              </p>
              <Link
                href="/dashboard/settings/billing"
                className="mt-2.5 flex items-center gap-1 text-xs font-bold transition-colors no-underline"
                style={{ color: "var(--ds-brand)" }}
              >
                Upgrade
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
          </div>
        )}
      </nav>
    </>
  );
}
