"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import FollowUpDrawer from "./FollowUpDrawer";
import { useDashboardData } from "@/components/providers/DashboardDataProvider";

export default function BottomNav() {
  const pathname = usePathname();
  const { followUps, isFree, loadingBell, removeFollowUp } = useDashboardData();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const count       = followUps.length;
  const onPipeline  = pathname.startsWith("/dashboard/pipeline") || pathname.startsWith("/dashboard/deals");
  const onContacts  = pathname.startsWith("/dashboard/contacts");
  const onInventory = pathname.startsWith("/dashboard/inventory");
  const onTeam      = pathname.startsWith("/dashboard/team");
  const onSettings  = pathname.startsWith("/dashboard/settings") || pathname.startsWith("/dashboard/broker");
  const onAlerts    = drawerOpen;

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
        className="fixed bottom-0 left-0 right-0 z-30 lg:hidden"
        style={{
          background: "var(--ds-bg)",
          borderTop: "1px solid var(--ds-border)",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
      >
        <div className="max-w-3xl mx-auto flex items-stretch h-16">

          {/* Pipeline */}
          <Link
            href="/dashboard/pipeline"
            className={`relative flex-1 flex flex-col items-center justify-center gap-1 transition-colors active:scale-[0.88] ${
              onPipeline ? "text-[var(--ds-brand)]" : "text-gray-400 hover:text-gray-600"
            }`}
          >
            {onPipeline && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[4px] rounded-b-full" style={{ background: "var(--ds-brand)" }} />
            )}
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={onPipeline ? 2.5 : 1.8}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 0v10m0-10a2 2 0 012 2h2a2 2 0 012-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
            </svg>
            <span className={`text-[10px] leading-none tracking-wide ${onPipeline ? "font-bold" : "font-medium"}`}>
              Pipeline
            </span>
          </Link>

          {/* Contacts */}
          <Link
            href="/dashboard/contacts"
            className={`relative flex-1 flex flex-col items-center justify-center gap-1 transition-colors active:scale-[0.88] ${
              onContacts ? "text-[var(--ds-brand)]" : "text-gray-400 hover:text-gray-600"
            }`}
          >
            {onContacts && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[4px] rounded-b-full" style={{ background: "var(--ds-brand)" }} />
            )}
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={onContacts ? 2.5 : 1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
            </svg>
            <span className={`text-[10px] leading-none tracking-wide ${onContacts ? "font-bold" : "font-medium"}`}>
              Contacts
            </span>
          </Link>

          {/* Inventory */}
          <Link
            href="/dashboard/inventory"
            className={`relative flex-1 flex flex-col items-center justify-center gap-1 transition-colors active:scale-[0.88] ${
              onInventory ? "text-[var(--ds-brand)]" : "text-gray-400 hover:text-gray-600"
            }`}
          >
            {onInventory && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[4px] rounded-b-full" style={{ background: "var(--ds-brand)" }} />
            )}
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={onInventory ? 2.5 : 1.8}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            <span className={`text-[10px] leading-none tracking-wide ${onInventory ? "font-bold" : "font-medium"}`}>
              Inventory
            </span>
          </Link>

          {/* Team */}
          <Link
            href="/dashboard/team"
            className={`relative flex-1 flex flex-col items-center justify-center gap-1 transition-colors active:scale-[0.88] ${
              onTeam ? "text-[var(--ds-brand)]" : "text-gray-400 hover:text-gray-600"
            }`}
          >
            {onTeam && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[4px] rounded-b-full" style={{ background: "var(--ds-brand)" }} />
            )}
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={onTeam ? 2.5 : 1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <span className={`text-[10px] leading-none tracking-wide ${onTeam ? "font-bold" : "font-medium"}`}>
              Team
            </span>
          </Link>

          {/* Settings */}
          <Link
            href="/dashboard/settings"
            className={`relative flex-1 flex flex-col items-center justify-center gap-1 transition-colors active:scale-[0.88] ${
              onSettings ? "text-[var(--ds-brand)]" : "text-gray-400 hover:text-gray-600"
            }`}
          >
            {onSettings && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[4px] rounded-b-full" style={{ background: "var(--ds-brand)" }} />
            )}
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={onSettings ? 2.5 : 1.8}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span className={`text-[10px] leading-none tracking-wide ${onSettings ? "font-bold" : "font-medium"}`}>
              Settings
            </span>
          </Link>

          {/* Follow-ups */}
          <button
            onClick={() => setDrawerOpen(true)}
            className={`relative flex-1 flex flex-col items-center justify-center gap-1 transition-colors active:scale-[0.88] ${
              onAlerts
                ? "text-[var(--ds-brand)]"
                : count > 0
                ? "text-amber-500 hover:text-amber-600"
                : "text-gray-400 hover:text-gray-600"
            }`}
          >
            {onAlerts && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[4px] rounded-b-full" style={{ background: "var(--ds-brand)" }} />
            )}
            <span className="relative inline-flex">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={onAlerts ? 2.5 : 1.8}>
                <path strokeLinecap="round" strokeLinejoin="round"
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              {!loadingBell && count > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-0.5 flex items-center justify-center rounded-full bg-red-500 text-white text-[9px] font-bold leading-none">
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </span>
            <span className={`text-[10px] leading-none tracking-wide ${onAlerts ? "font-bold" : "font-medium"}`}>
              Follow-ups
            </span>
          </button>

        </div>
      </nav>
    </>
  );
}
