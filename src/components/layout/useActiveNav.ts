"use client";

import { usePathname } from "next/navigation";
import { matchNav, type NavKey } from "./navItems";

/** Active primary-nav item for the current route (single source of truth). */
export function useActiveNav(): NavKey | null {
  const pathname = usePathname();
  return matchNav(pathname ?? "");
}
