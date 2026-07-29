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

  // Poll follow-ups on mount and every 5 minutes.
  //
  // Written as a promise chain rather than an async function invoked from the
  // effect body so that every state update lands in a continuation instead of
  // synchronously inside the effect (react-hooks/set-state-in-effect).
  //
  // `cancelled` matters here beyond unmount: a poll in flight when the provider
  // tears down would otherwise set state on a dead component.
  useEffect(() => {
    let cancelled = false;

    const poll = () => {
      fetch("/api/followups")
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
        .then((data: FollowUp[]) => {
          if (cancelled) return;
          setFollowUps(data);
          setErrorBell(false);
        })
        .catch(() => {
          if (!cancelled) setErrorBell(true);
        })
        .finally(() => {
          if (!cancelled) setLoadingBell(false);
        });
    };

    poll();
    const interval = setInterval(poll, 5 * 60 * 1000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  const removeFollowUp = useCallback((id: string) => {
    setFollowUps((prev) => prev.filter((f) => f.id !== id));
  }, []);

  return (
    <DashboardDataContext.Provider value={{ followUps, loadingBell, errorBell, removeFollowUp }}>
      {children}
    </DashboardDataContext.Provider>
  );
}
