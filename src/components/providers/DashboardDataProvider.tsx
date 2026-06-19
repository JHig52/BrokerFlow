"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";

export interface FollowUp {
  id: string;
  buyer_name: string;
  stage: string;
  last_stage_change: string;
  developer: string | null;
  project: string | null;
  next_action?: string | null;
  next_action_date?: string | null;
  reason?: "next_action" | "stale";
}

interface DashboardData {
  followUps: FollowUp[];
  isFree: boolean;
  loadingBell: boolean;
  /** Remove a single follow-up locally (e.g. after snoozing). */
  removeFollowUp: (id: string) => void;
}

const DashboardDataContext = createContext<DashboardData | null>(null);

export function useDashboardData(): DashboardData {
  const ctx = useContext(DashboardDataContext);
  if (!ctx) throw new Error("useDashboardData must be used within DashboardDataProvider");
  return ctx;
}

export default function DashboardDataProvider({ children }: { children: React.ReactNode }) {
  const [followUps, setFollowUps]     = useState<FollowUp[]>([]);
  const [loadingBell, setLoadingBell] = useState(true);
  const [isFree, setIsFree]           = useState(false);

  const fetchFollowUps = useCallback(async () => {
    try {
      const res = await fetch("/api/followups");
      if (res.ok) setFollowUps(await res.json());
    } catch { /* silent */ }
    finally { setLoadingBell(false); }
  }, []);

  useEffect(() => {
    let free = false;
    fetch("/api/user/plan")
      .then((r) => r.json())
      .then((d) => { if (d.isFree) { free = true; setIsFree(true); setLoadingBell(false); } else fetchFollowUps(); })
      .catch(() => fetchFollowUps());
    const interval = setInterval(() => { if (!free) fetchFollowUps(); }, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchFollowUps]);

  const removeFollowUp = useCallback((id: string) => {
    setFollowUps((prev) => prev.filter((f) => f.id !== id));
  }, []);

  return (
    <DashboardDataContext.Provider value={{ followUps, isFree, loadingBell, removeFollowUp }}>
      {children}
    </DashboardDataContext.Provider>
  );
}
