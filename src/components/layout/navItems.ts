import React from "react";

/**
 * Single source of truth for primary navigation (Phase 3 §5.1, F-01):
 * canonical order Pipeline · Contacts · Inventory · Team · Settings on both
 * breakpoints. Follow-ups is a drawer trigger, never a nav destination — it
 * is rendered by NavShell as a bell button (desktop) / 6th bell tab (mobile),
 * not listed here.
 */

export type NavKey = "pipeline" | "contacts" | "inventory" | "team" | "settings";

/**
 * Pure active-route matcher — reproduces the logic previously duplicated in
 * SideNav.tsx:91-95 and BottomNav.tsx:15-19: Pipeline owns /dashboard/deals;
 * Settings owns /dashboard/broker.
 */
export function matchNav(pathname: string): NavKey | null {
  if (pathname.startsWith("/dashboard/pipeline") || pathname.startsWith("/dashboard/deals")) return "pipeline";
  if (pathname.startsWith("/dashboard/contacts")) return "contacts";
  if (pathname.startsWith("/dashboard/inventory")) return "inventory";
  if (pathname.startsWith("/dashboard/team")) return "team";
  if (pathname.startsWith("/dashboard/settings") || pathname.startsWith("/dashboard/broker")) return "settings";
  return null;
}

// Hand-authored inline SVG icons (Phase 2 §6): 24×24 viewBox, currentColor,
// strokeWidth 1.8 inactive → 2.5 active. Paths moved verbatim from
// SideNav.tsx / BottomNav.tsx.
function icon(path: string) {
  const Icon = (active: boolean, className = "w-[18px] h-[18px]") =>
    React.createElement(
      "svg",
      {
        className,
        fill: "none",
        viewBox: "0 0 24 24",
        stroke: "currentColor",
        strokeWidth: active ? 2.5 : 1.8,
      },
      React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", d: path })
    );
  return Icon;
}

const PIPELINE_PATH =
  "M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 0v10m0-10a2 2 0 012 2h2a2 2 0 012-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2";
const CONTACTS_PATH =
  "M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z";
const INVENTORY_PATH =
  "M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4";
const TEAM_PATH =
  "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z";
const SETTINGS_GEAR_PATH =
  "M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z";
const SETTINGS_DOT_PATH = "M15 12a3 3 0 11-6 0 3 3 0 016 0z";
export const BELL_PATH =
  "M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9";

const settingsIcon = (active: boolean, className = "w-[18px] h-[18px]") =>
  React.createElement(
    "svg",
    { className, fill: "none", viewBox: "0 0 24 24", stroke: "currentColor", strokeWidth: active ? 2.5 : 1.8 },
    React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", d: SETTINGS_GEAR_PATH }),
    React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", d: SETTINGS_DOT_PATH })
  );

export const bellIcon = icon(BELL_PATH);

export interface NavItem {
  key: NavKey;
  href: string;
  label: string;
  icon: (active: boolean, className?: string) => React.ReactNode;
}

export const NAV_ITEMS: NavItem[] = [
  { key: "pipeline",  href: "/dashboard/pipeline",  label: "Pipeline",  icon: icon(PIPELINE_PATH) },
  { key: "contacts",  href: "/dashboard/contacts",  label: "Contacts",  icon: icon(CONTACTS_PATH) },
  { key: "inventory", href: "/dashboard/inventory", label: "Inventory", icon: icon(INVENTORY_PATH) },
  { key: "team",      href: "/dashboard/team",      label: "Team",      icon: icon(TEAM_PATH) },
  { key: "settings",  href: "/dashboard/settings",  label: "Settings",  icon: settingsIcon },
];
