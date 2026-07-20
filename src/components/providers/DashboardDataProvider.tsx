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
  loadingBell: boolean;
  /** True when the last follow-up fetch failed — followUps may be stale/incomplete, not "zero". */
  errorBell: boolean;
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
  const [errorBell, setErrorBell]     = useState(false);

  const fetchFollowUps = useCallback(async () => {
    try {
      const res = await fetch("/api/followups");
      if (res.ok) { setFollowUps(await res.json()); setErrorBell(false); }
      else setErrorBell(true);
    } catch { setErrorBell(true); }
    finally { setLoadingBell(false); }
  }, []);

  useEffect(() => {
    fetchFollowUps();
    const interval = setInterval(fetchFollowUps, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchFollowUps]);

  const removeFollowUp = useCallback((id: string) => {
    setFollowUps((prev) => prev.filter((f) => f.id !== id));
  }, []);

  return (
    <DashboardDataContext.Provider value={{ followUps, loadingBell, errorBell, removeFollowUp }}>
      {children}
    </DashboardDataContext.Provider>
  );
}
