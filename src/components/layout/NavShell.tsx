"use client";

import { useState } from "react";
import Link from "next/link";
import FollowUpDrawer from "./FollowUpDrawer";
import CountBadge from "@/components/ui/CountBadge";
import { useDashboardData } from "@/components/providers/DashboardDataProvider";
import { NAV_ITEMS, bellIcon } from "./navItems";
import { useActiveNav } from "./useActiveNav";

/**
 * The unified responsive navigation shell (Phase 3 §5.1, F-01, F-08) —
 * replaces SideNav.tsx + BottomNav.tsx. One nav-item source of truth
 * (navItems.ts), one active-route helper (useActiveNav), and ONE
 * FollowUpDrawer mount shared by both surfaces.
 *
 * Layout switches at `lg` (1024px): fixed 224px sidebar ≥lg, fixed bottom tab
 * bar <lg. Follow-ups is a drawer trigger on both surfaces — a sidebar bell
 * button on desktop, the 6th bell tab on mobile (tap opens the sheet, no
 * navigation) so the overdue-count badge stays visible (F-01).
 */
export default function NavShell() {
  const active = useActiveNav();
  const { followUps, isFree, loadingBell, removeFollowUp } = useDashboardData();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const count = followUps.length;
  const showBadge = !loadingBell && count > 0;

  return (
    <>
      {/* The single drawer mount for both nav surfaces */}
      <FollowUpDrawer
        open={drawerOpen}
        followUps={followUps}
        onClose={() => setDrawerOpen(false)}
        onSnooze={removeFollowUp}
        isFree={isFree}
      />

      {/* ── Desktop sidebar (≥lg) ─────────────────────────────────────── */}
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
          {NAV_ITEMS.map((item) => {
            const isActive = active === item.key;
            return (
              <SidebarRow key={item.key} href={item.href} active={isActive} icon={item.icon(isActive)}>
                {item.label}
              </SidebarRow>
            );
          })}

          {/* Follow-ups: drawer trigger, never a route (F-01) */}
          <button
            onClick={() => setDrawerOpen(true)}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm transition-colors text-left font-medium cursor-pointer"
            style={
              drawerOpen
                ? { background: "var(--ds-brand-softer)", color: "var(--ds-brand)" }
                : showBadge
                ? { color: "var(--ds-warning)" }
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
                color: drawerOpen ? "var(--ds-brand)" : showBadge ? "var(--ds-warning)" : "var(--ds-text-subtle)",
              }}
            >
              {bellIcon(drawerOpen)}
            </span>
            <span className="flex-1">Follow-ups</span>
            {showBadge && <CountBadge count={count} />}
          </button>
        </div>

        <div className="h-px mx-4" style={{ background: "var(--ds-border)" }} />

        {/* Free-plan upgrade card */}
        {isFree && (
          <div className="px-4 py-4">
            <div
              className="rounded-xl px-3.5 py-3"
              style={{ background: "var(--ds-brand-softer)", border: "1px solid var(--ds-brand-medium)" }}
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

      {/* ── Mobile bottom tab bar (<lg) ───────────────────────────────── */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-30 lg:hidden"
        style={{
          background: "var(--ds-bg)",
          borderTop: "1px solid var(--ds-border)",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
      >
        <div className="max-w-3xl mx-auto flex items-stretch h-16">
          {NAV_ITEMS.map((item) => {
            const isActive = active === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                className="relative flex-1 flex flex-col items-center justify-center gap-1 transition-colors active:scale-[0.88]"
                style={{ color: isActive ? "var(--ds-brand)" : "var(--ds-text-subtle)" }}
              >
                {isActive && <ActiveNotch />}
                {item.icon(isActive, "w-5 h-5")}
                <span className={`text-[10px] leading-none tracking-wide ${isActive ? "font-bold" : "font-medium"}`}>
                  {item.label}
                </span>
              </Link>
            );
          })}

          {/* Follow-ups bell — 6th item, opens the drawer, no navigation (F-01) */}
          <button
            onClick={() => setDrawerOpen(true)}
            className="relative flex-1 flex flex-col items-center justify-center gap-1 transition-colors active:scale-[0.88] cursor-pointer"
            style={{
              color: drawerOpen ? "var(--ds-brand)" : showBadge ? "var(--ds-warning)" : "var(--ds-text-subtle)",
            }}
          >
            {drawerOpen && <ActiveNotch />}
            <span className="relative inline-flex">
              {bellIcon(drawerOpen, "w-5 h-5")}
              {showBadge && (
                <span className="absolute -top-1.5 -right-1.5">
                  <CountBadge count={count} />
                </span>
              )}
            </span>
            <span className={`text-[10px] leading-none tracking-wide ${drawerOpen ? "font-bold" : "font-medium"}`}>
              Follow-ups
            </span>
          </button>
        </div>
      </nav>
    </>
  );
}

function ActiveNotch() {
  return (
    <span
      className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[4px] rounded-b-full"
      style={{ background: "var(--ds-brand)" }}
    />
  );
}

function SidebarRow({
  href,
  active,
  icon,
  children,
}: {
  href: string;
  active: boolean;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm transition-colors ${
        active ? "font-semibold" : "font-medium"
      }`}
      style={active ? { background: "var(--ds-brand-softer)", color: "var(--ds-brand)" } : undefined}
      onMouseEnter={(e) => {
        if (!active) e.currentTarget.style.background = "var(--ds-bg-medium)";
      }}
      onMouseLeave={(e) => {
        if (!active) e.currentTarget.style.background = "";
      }}
    >
      <span className="shrink-0" style={{ color: active ? "var(--ds-brand)" : "var(--ds-text-subtle)" }}>
        {icon}
      </span>
      <span className="flex-1" style={{ color: active ? "var(--ds-brand)" : "var(--ds-text-body)" }}>
        {children}
      </span>
    </Link>
  );
}
