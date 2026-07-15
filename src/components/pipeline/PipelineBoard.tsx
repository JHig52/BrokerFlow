"use client";

import { useState, useCallback, useRef, useEffect, useMemo, useSyncExternalStore } from "react";
import {
  DndContext, DragOverlay, PointerSensor, TouchSensor, KeyboardSensor,
  useSensor, useSensors, closestCorners,
  type DragStartEvent, type DragOverEvent, type DragEndEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { STAGES, type Deal, type StageId } from "@/types/deals";
import { stageDotColor } from "@/components/ui/StageDot";
import Column from "./Column";
import DealCard from "./DealCard";
import AddDealModal from "./AddDealModal";
import DeleteDealModal from "./DeleteDealModal";
import PerDealPrompt from "./PerDealPrompt";
import TurnedOverCelebration from "./TurnedOverCelebration";
import SoftUpgradeModal from "@/components/ui/SoftUpgradeModal";
import { useDashboardData } from "@/components/providers/DashboardDataProvider";

const CACHE_KEY = "brokerflow_pipeline_v1";

const emptySubscribe = () => () => {};
function useMounted() {
  return useSyncExternalStore(emptySubscribe, () => true, () => false);
}

type SortKey = "date_added" | "last_updated" | "value_desc" | "developer_az";
const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "date_added",   label: "Date added" },
  { value: "last_updated", label: "Last updated" },
  { value: "value_desc",   label: "Value ↓" },
  { value: "developer_az", label: "Developer A-Z" },
];

function FilterPill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      style={active ? { background: "var(--ds-brand)", borderColor: "var(--ds-brand)" } : undefined}
      className={`shrink-0 text-xs font-medium px-3 py-1.5 rounded-full border transition-[transform,background-color,border-color,color] duration-150 active:scale-[0.95] ${
        active
          ? "text-white border-transparent"
          : "border-[var(--ds-border)] text-[var(--ds-text-body)] hover:border-[var(--ds-brand-medium)]"
      }`}>
      {children}
    </button>
  );
}

function mapRow(row: Record<string, string>): Deal {
  return {
    id:              row.id,
    stage:           row.stage as StageId,
    clientName:      row.buyer_name,
    property:        [row.unit_no, row.project].filter(Boolean).join(" · "),
    developer:       row.developer ?? "",
    lastStageChange: row.last_stage_change ?? row.updated_at ?? new Date().toISOString(),
    unitPrice:       row.unit_price ? Number(row.unit_price) / 100 : undefined,
    propertyType:    (row.property_type as Deal["propertyType"]) ?? undefined,
    updatedAt:       row.updated_at,
  };
}

function formatPHP(n: number) {
  if (n >= 1_000_000) return `₱${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `₱${(n / 1_000).toFixed(0)}K`;
  return `₱${n.toLocaleString("en-PH")}`;
}

interface Props {
  initialDeals: Deal[];
  isFree?: boolean;
}

export default function PipelineBoard({ initialDeals, isFree = false }: Props) {
  const [deals, setDeals]               = useState<Deal[]>(initialDeals);
  const [activeId, setActiveId]         = useState<string | null>(null);
  const [saving, setSaving]             = useState<Set<string>>(new Set());
  const [showAddDeal, setShowAddDeal]   = useState(false);
  const [isOffline, setIsOffline]       = useState(false);
  const [devFilter, setDevFilter]       = useState("all");
  const [stageFilter, setStageFilter]   = useState<StageId | "all">("all");
  const [searchQuery, setSearchQuery]   = useState("");
  const [sortKey, setSortKey]           = useState<SortKey>("date_added");
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [perDealPrompt, setPerDealPrompt] = useState<{ dealName: string; checkoutUrl: string } | null>(null);
  const [turnedOverCelebration, setTurnedOverCelebration] = useState<{ dealName: string; unitPrice?: number } | null>(null);
  const [showBellTooltip, setShowBellTooltip] = useState(false);
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);
  const [dealToDelete, setDealToDelete] = useState<Deal | null>(null);
  const [view, setView]                 = useState<"board" | "archived">("board");
  const [archivedDeals, setArchivedDeals] = useState<Deal[]>([]);
  const [archivedLoading, setArchivedLoading] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);
  const mounted = useMounted();

  // ── Overdue deal IDs (for orange dot on deal cards) ──────────────────────
  const { followUps } = useDashboardData();
  const overdueDealIds = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return new Set(
      followUps
        .filter((f) => {
          if (f.reason !== "next_action") return false;
          if (!f.next_action_date) return false;
          return new Date(f.next_action_date) <= today;
        })
        .map((f) => f.id)
    );
  }, [followUps]);

  // Close bell tooltip on outside click
  useEffect(() => {
    if (!showBellTooltip) return;
    function handleOutside(e: MouseEvent | TouchEvent) {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) setShowBellTooltip(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, [showBellTooltip]);

  const savedStages = useRef<Map<string, StageId>>(
    new Map(initialDeals.map((d) => [d.id, d.stage]))
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor,   { activationConstraint: { delay: 150, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const developers = useMemo(
    () => [...new Set(deals.map((d) => d.developer).filter(Boolean))].sort(),
    [deals]
  );

  // Apply search + dev/stage filters + sort
  const visibleDeals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = deals.filter((d) => {
      const matchDev   = devFilter === "all" || d.developer === devFilter;
      const matchStage = stageFilter === "all" || d.stage === stageFilter;
      const matchSearch = !q || [d.clientName, d.developer, d.property]
        .some((s) => s?.toLowerCase().includes(q));
      return matchDev && matchStage && matchSearch;
    });
    list = [...list].sort((a, b) => {
      switch (sortKey) {
        case "last_updated":  return (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");
        case "value_desc":    return (b.unitPrice ?? 0) - (a.unitPrice ?? 0);
        case "developer_az":  return a.developer.localeCompare(b.developer);
        default:              return 0; // date_added = server order, preserve
      }
    });
    return list;
  }, [deals, devFilter, stageFilter, searchQuery, sortKey]);

  const hasFilters  = devFilter !== "all" || stageFilter !== "all" || !!searchQuery.trim();
  const activeDeal  = deals.find((d) => d.id === activeId) ?? null;

  const activeDealCount = useMemo(
    () => deals.filter((d) => d.stage !== "turned_over").length,
    [deals]
  );

  // ── Summary strip metrics ─────────────────────────────────────────────────
  const summaryMetrics = useMemo(() => {
    // eslint-disable-next-line react-hooks/purity
    const now = Date.now();
    const startOfMonth = new Date(); startOfMonth.setDate(1); startOfMonth.setHours(0,0,0,0);
    const totalValue = deals.reduce((s, d) => s + (d.unitPrice ?? 0), 0);
    const staleCount = deals.filter((d) =>
      d.stage !== "turned_over" &&
      (now - new Date(d.lastStageChange).getTime()) >= 3 * 86400000
    ).length;
    const closedThisMonth = deals.filter((d) =>
      d.stage === "turned_over" && new Date(d.lastStageChange) >= startOfMonth
    ).length;
    return { totalValue, staleCount, closedThisMonth };
  }, [deals]);

  // ── localStorage + offline ────────────────────────────────────────────────
  useEffect(() => {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(deals)); } catch {}
  }, [deals]);

  useEffect(() => {
    const onOffline = () => setIsOffline(true);
    const onOnline = async () => {
      setIsOffline(false);
      try {
        const res = await fetch("/api/deals");
        if (res.ok) setDeals((await res.json()).map(mapRow));
      } catch {}
    };
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  // ── Load archived deals ───────────────────────────────────────────────────
  async function loadArchived() {
    setArchivedLoading(true);
    try {
      const res = await fetch("/api/deals?archived=1");
      if (res.ok) setArchivedDeals((await res.json()).map(mapRow));
    } catch {}
    setArchivedLoading(false);
  }

  async function handleRestore(id: string) {
    await fetch(`/api/deals/${id}/archive?restore=1`, { method: "POST" });
    setArchivedDeals((prev) => prev.filter((d) => d.id !== id));
    // Reload active deals so restored deal appears
    try {
      const res = await fetch("/api/deals");
      if (res.ok) setDeals((await res.json()).map(mapRow));
    } catch {}
  }

  // ── Drag handlers ─────────────────────────────────────────────────────────
  const persistStage = useCallback(async (id: string, stage: StageId, prevStage: StageId) => {
    setSaving((s) => new Set(s).add(id));
    try {
      const res = await fetch(`/api/deals/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage }),
      });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      savedStages.current.set(id, stage);
      if (data.perDealCheckoutUrl) {
        setPerDealPrompt({ dealName: data.buyer_name ?? "this deal", checkoutUrl: data.perDealCheckoutUrl });
      } else if (stage === "turned_over") {
        const deal = deals.find((d) => d.id === id);
        setTurnedOverCelebration({ dealName: data.buyer_name ?? "this deal", unitPrice: deal?.unitPrice });
      }
      await fetch(`/api/deals/${id}/activity`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "stage_change",
          text: `Moved: ${STAGES.find((s) => s.id === prevStage)?.label} → ${STAGES.find((s) => s.id === stage)?.label}`,
        }),
      });
    } catch {
      const rollback = savedStages.current.get(id) ?? prevStage;
      setDeals((prev) => prev.map((d) => (d.id === id ? { ...d, stage: rollback } : d)));
    } finally {
      setSaving((s) => { const n = new Set(s); n.delete(id); return n; });
    }
  }, []);

  function handleDragStart({ active }: DragStartEvent) { setActiveId(active.id as string); }

  function handleDragOver({ active, over }: DragOverEvent) {
    if (!over) return;
    const aId = active.id as string;
    const deal = deals.find((d) => d.id === aId);
    if (!deal) return;
    const overStage = STAGES.find((s) => s.id === over.id);
    if (overStage && deal.stage !== overStage.id) {
      setDeals((prev) => prev.map((d) => d.id === aId ? { ...d, stage: overStage.id } : d));
      return;
    }
    const overDeal = deals.find((d) => d.id === over.id);
    if (overDeal && deal.stage !== overDeal.stage) {
      setDeals((prev) => prev.map((d) => d.id === aId ? { ...d, stage: overDeal.stage } : d));
    }
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null);
    if (!over) return;
    const aId = active.id as string;
    const finalDeal = deals.find((d) => d.id === aId);
    if (!finalDeal) return;
    const originalStage = savedStages.current.get(aId) ?? finalDeal.stage;
    if (finalDeal.stage !== originalStage) {
      setDeals((prev) => prev.map((d) => d.id === aId ? { ...d, lastStageChange: new Date().toISOString() } : d));
      persistStage(aId, finalDeal.stage, originalStage);
    }
  }

  function handleDealAdded(deal: Deal) {
    setDeals((prev) => [deal, ...prev]);
    savedStages.current.set(deal.id, deal.stage);
  }

  // ── Delete / Archive / Mark Contacted ────────────────────────────────────
  async function handleDeleteConfirm() {
    if (!dealToDelete) return;
    const res = await fetch(`/api/deals/${dealToDelete.id}`, { method: "DELETE" });
    if (res.ok) {
      setDeals((prev) => prev.filter((d) => d.id !== dealToDelete.id));
      setDealToDelete(null);
    }
  }

  async function handleArchive(id: string) {
    const res = await fetch(`/api/deals/${id}/archive`, { method: "POST" });
    if (res.ok) setDeals((prev) => prev.filter((d) => d.id !== id));
  }

  async function handleMarkContacted(id: string) {
    await fetch(`/api/deals/${id}/activity`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "call", text: "Marked as contacted" }),
    });
    // Reset stale timer by updating the deal's lastStageChange locally
    setDeals((prev) => prev.map((d) =>
      d.id === id ? { ...d, lastStageChange: new Date().toISOString(), updatedAt: new Date().toISOString() } : d
    ));
  }

  const dealsByStage = (stageId: StageId) => visibleDeals.filter((d) => d.stage === stageId);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      {/* ── Header ── */}
      <div className="bg-white border-b border-gray-100 px-4 lg:px-8 pt-8 lg:pt-6 pb-3 lg:pb-4 sticky top-0 z-20">
        <div className="flex items-end lg:items-start justify-between gap-4">
          <div>
            {/* Eyebrow — hidden on desktop where sidebar provides context */}
            <p className="text-[9px] font-bold tracking-[0.15em] uppercase text-gray-400 leading-none mb-1 lg:hidden">BrokerFlow</p>
            <div className="flex items-center gap-2">
              <h1 className="text-xl lg:text-2xl font-extrabold tracking-tight text-gray-900 leading-none">Pipeline</h1>
              {isOffline && (
                <span className="text-[10px] font-semibold text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">Offline</span>
              )}
            </div>
            <p className="text-xs text-gray-400 mt-1">
              {hasFilters
                ? `${visibleDeals.length} of ${deals.length} deal${deals.length !== 1 ? "s" : ""}`
                : `${deals.length} deal${deals.length !== 1 ? "s" : ""}`}
              {summaryMetrics.totalValue > 0 && !hasFilters && (
                <span className="ml-1.5 text-[var(--ds-brand)] font-semibold">· {formatPHP(summaryMetrics.totalValue)}</span>
              )}
            </p>

            {/* Summary metrics — inline in header on desktop, replaces the strip below */}
            {deals.length > 0 && view === "board" && (
              <div className="hidden lg:flex items-center gap-4 mt-3">
                <div className="flex items-center gap-1.5">
                  <span className={`text-sm font-bold tabular-nums ${activeDealCount > 0 ? "text-[var(--ds-brand)]" : "text-gray-300"}`}>{activeDealCount}</span>
                  <span className="text-xs text-gray-400">Active</span>
                </div>
                <div className="w-px h-3 bg-gray-200" />
                <div className="flex items-center gap-1.5">
                  <span className={`text-sm font-bold tabular-nums ${summaryMetrics.totalValue > 0 ? "text-[var(--ds-brand)]" : "text-gray-300"}`}>{formatPHP(summaryMetrics.totalValue)}</span>
                  <span className="text-xs text-gray-400">Pipeline</span>
                </div>
                <div className="w-px h-3 bg-gray-200" />
                <div className="flex items-center gap-1.5">
                  <span className={`text-sm font-bold tabular-nums ${summaryMetrics.staleCount > 0 ? "text-amber-500" : "text-gray-300"}`}>{summaryMetrics.staleCount}</span>
                  <span className="text-xs text-gray-400">Follow-up</span>
                </div>
                <div className="w-px h-3 bg-gray-200" />
                <div className="flex items-center gap-1.5">
                  <span className={`text-sm font-bold tabular-nums ${summaryMetrics.closedThisMonth > 0 ? "text-green-500" : "text-gray-300"}`}>{summaryMetrics.closedThisMonth}</span>
                  <span className="text-xs text-gray-400">Closed</span>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 pb-0.5 shrink-0">
            {/* Archived tab toggle */}
            <button
              onClick={() => {
                if (view === "board") { setView("archived"); loadArchived(); }
                else setView("board");
              }}
              className={`text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors ${
                view === "archived"
                  ? "bg-amber-500 border-amber-500 text-white"
                  : "border-gray-200 text-gray-500 hover:border-amber-400 hover:text-amber-600"
              }`}
            >
              {view === "archived" ? "← Board" : "Archived"}
            </button>

            {hasFilters && view === "board" && (
              <button onClick={() => { setDevFilter("all"); setStageFilter("all"); setSearchQuery(""); }}
                className="text-xs font-semibold text-gray-400 hover:text-gray-700 underline underline-offset-2">
                Clear
              </button>
            )}

            {/* Bell nudge — mobile only; desktop uses sidebar Follow-ups */}
            {isFree && (
              <div ref={bellRef} className="relative lg:hidden">
                <button onClick={() => setShowBellTooltip((v) => !v)} aria-label="Follow-up reminders"
                  className="relative w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors">
                  <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                  <span className="absolute top-1 right-1 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--ds-brand-medium)] opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--ds-brand-medium)]" />
                  </span>
                </button>
                {showBellTooltip && (
                  <div className="absolute right-0 top-full mt-2.5 w-52 bg-white rounded-2xl shadow-lg border border-gray-100 p-4 z-50">
                    <div className="absolute -top-1.5 right-2.5 w-3 h-3 bg-white border-l border-t border-gray-100 rotate-45" />
                    <p className="text-xs text-gray-600 leading-relaxed">
                      Never miss a follow-up. BrokerFlow can remind you when a client needs attention. Available on Solo.
                    </p>
                    <button onClick={() => { setShowBellTooltip(false); setShowFollowUpModal(true); }}
                      className="mt-2.5 text-xs font-bold text-[var(--ds-brand)] hover:text-[var(--ds-brand-strong)] transition-colors">
                      Learn more →
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Add Deal button */}
            {view === "board" && (
              <button onClick={() => setShowAddDeal(true)}
                className="text-xs font-bold text-white px-3.5 py-1.5 rounded-full active:scale-[0.96] transition-[transform,background-color] duration-150" style={{ background: "var(--ds-brand)" }}>
                + Add Deal
              </button>
            )}
          </div>
        </div>

        {/* ── Desktop combined toolbar — sticks with the header as one unit ── */}
        {deals.length > 0 && view === "board" && (
          <div className="hidden lg:flex items-center gap-3 mt-3 pt-3 border-t border-gray-100 -mx-8 px-8 pb-1">
          {/* Search */}
          <div className="relative w-64 shrink-0">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="search"
              placeholder="Search client, developer…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-full border border-gray-200 bg-gray-50 pl-8 pr-3 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--ds-brand)] focus:border-transparent"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          {/* Sort */}
          <div className="relative shrink-0">
            <button onClick={() => setShowSortMenu((v) => !v)}
              className="flex items-center gap-1 text-xs font-medium text-gray-500 border border-gray-200 rounded-full px-2.5 py-1.5 hover:border-[var(--ds-brand-medium)] hover:text-[var(--ds-brand)] transition-colors">
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
              </svg>
              {SORT_OPTIONS.find((s) => s.value === sortKey)?.label}
            </button>
            {showSortMenu && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setShowSortMenu(false)} />
                <div className="dropdown-menu [--dropdown-origin:top_left] absolute left-0 top-9 z-40 w-44 bg-white rounded-xl shadow-lg border border-gray-100 py-1 overflow-hidden">
                  {SORT_OPTIONS.map((opt) => (
                    <button key={opt.value}
                      onClick={() => { setSortKey(opt.value); setShowSortMenu(false); }}
                      className={`w-full text-left px-3 py-2 text-xs transition-colors ${
                        sortKey === opt.value
                          ? "text-[var(--ds-brand)] font-semibold bg-[var(--ds-brand-softer)]"
                          : "text-gray-700 hover:bg-gray-50"
                      }`}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="w-px h-4 bg-gray-200 shrink-0" />

          {/* Dev filter pills */}
          {developers.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0 max-w-[260px]">
              <FilterPill active={devFilter === "all"} onClick={() => setDevFilter("all")}>All Devs</FilterPill>
              {developers.map((dev) => (
                <FilterPill key={dev} active={devFilter === dev} onClick={() => setDevFilter(devFilter === dev ? "all" : dev)}>
                  {dev}
                </FilterPill>
              ))}
            </div>
          )}

          <div className="w-px h-4 bg-gray-200 shrink-0" />

          {/* Stage filter pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar flex-1">
            <FilterPill active={stageFilter === "all"} onClick={() => setStageFilter("all")}>All Stages</FilterPill>
            {STAGES.map((s) => (
              <FilterPill key={s.id} active={stageFilter === s.id} onClick={() => setStageFilter(stageFilter === s.id ? "all" : s.id)}>
                {s.label}
              </FilterPill>
            ))}
          </div>
        </div>
      )}
      </div>{/* ── /Header ── */}

      {/* ── Archived view ── */}
      {view === "archived" && (
        <div className="max-w-2xl mx-auto px-4 py-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-700">Archived Deals</h2>
            <p className="text-xs text-gray-400">{archivedDeals.length} deal{archivedDeals.length !== 1 ? "s" : ""}</p>
          </div>
          {archivedLoading ? (
            <div className="text-sm text-gray-400 text-center py-10">Loading…</div>
          ) : archivedDeals.length === 0 ? (
            <div className="text-sm text-gray-400 text-center py-10">No archived deals.</div>
          ) : (
            archivedDeals.map((d) => (
              <div key={d.id} className="flex items-center justify-between bg-white rounded-xl border border-gray-100 px-4 py-3 gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-800 truncate">{d.clientName}</p>
                  <p className="text-xs text-gray-400 truncate mt-0.5">{d.property || d.developer}</p>
                </div>
                <button onClick={() => handleRestore(d.id)}
                  className="shrink-0 text-xs font-semibold text-[var(--ds-brand)] border border-[var(--ds-brand-medium)] px-3 py-1.5 rounded-full hover:bg-[var(--ds-brand-softer)] transition-colors">
                  Restore
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {view === "board" && (
        <>
          {/* ── Summary strip — mobile only; desktop shows metrics inline in the header ── */}
          {deals.length > 0 && (
            <div className="lg:hidden bg-white border-b border-gray-100 px-4 py-2 flex gap-4 overflow-x-auto no-scrollbar">
              <div className="shrink-0 text-center">
                <p className={`text-lg font-bold leading-none ${activeDealCount > 0 ? "text-[var(--ds-brand)]" : "text-gray-300"}`}>{activeDealCount}</p>
                <p className="text-[10px] text-gray-400 mt-0.5">Active</p>
              </div>
              <div className="w-px bg-gray-100 shrink-0" />
              <div className="shrink-0 text-center">
                <p className={`text-lg font-bold leading-none ${summaryMetrics.totalValue > 0 ? "text-[var(--ds-brand)]" : "text-gray-300"}`}>{formatPHP(summaryMetrics.totalValue)}</p>
                <p className="text-[10px] text-gray-400 mt-0.5">Pipeline</p>
              </div>
              <div className="w-px bg-gray-100 shrink-0" />
              <div className="shrink-0 text-center">
                <p className={`text-lg font-bold leading-none ${summaryMetrics.staleCount > 0 ? "text-amber-500" : "text-gray-300"}`}>
                  {summaryMetrics.staleCount}
                </p>
                <p className="text-[10px] text-gray-400 mt-0.5">Follow-up</p>
              </div>
              <div className="w-px bg-gray-100 shrink-0" />
              <div className="shrink-0 text-center">
                <p className={`text-lg font-bold leading-none ${summaryMetrics.closedThisMonth > 0 ? "text-green-500" : "text-gray-300"}`}>
                  {summaryMetrics.closedThisMonth}
                </p>
                <p className="text-[10px] text-gray-400 mt-0.5">Closed</p>
              </div>
            </div>
          )}

          {/* ── Search + Sort bar — mobile only ── */}
          {deals.length > 0 && (
            <div className="lg:hidden bg-white border-b border-gray-100 px-4 pt-2.5 pb-2 flex items-center gap-2">
              {/* Search */}
              <div className="relative flex-1">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="search"
                  placeholder="Search client, developer, property…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-full border border-gray-200 bg-gray-50 pl-8 pr-3 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--ds-brand)] focus:border-transparent"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>

              {/* Sort */}
              <div className="relative shrink-0">
                <button onClick={() => setShowSortMenu((v) => !v)}
                  className="flex items-center gap-1 text-xs font-medium text-gray-500 border border-gray-200 rounded-full px-2.5 py-1.5 hover:border-[var(--ds-brand-medium)] hover:text-[var(--ds-brand)] transition-colors">
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
                  </svg>
                  {SORT_OPTIONS.find((s) => s.value === sortKey)?.label}
                </button>
                {showSortMenu && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setShowSortMenu(false)} />
                    <div className="dropdown-menu absolute right-0 top-9 z-40 w-44 bg-white rounded-xl shadow-lg border border-gray-100 py-1 overflow-hidden">
                      {SORT_OPTIONS.map((opt) => (
                        <button key={opt.value}
                          onClick={() => { setSortKey(opt.value); setShowSortMenu(false); }}
                          className={`w-full text-left px-3 py-2 text-xs transition-colors ${
                            sortKey === opt.value
                              ? "text-[var(--ds-brand)] font-semibold bg-[var(--ds-brand-softer)]"
                              : "text-gray-700 hover:bg-gray-50"
                          }`}>
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* ── Filter pills — mobile only ── */}
          {deals.length > 0 && (
            <div className="lg:hidden bg-white border-b border-gray-100 sticky top-[57px] z-10">
              {developers.length > 0 && (
                <div className="flex gap-2 px-4 pt-2.5 pb-1.5 overflow-x-auto no-scrollbar">
                  <FilterPill active={devFilter === "all"} onClick={() => setDevFilter("all")}>All Devs</FilterPill>
                  {developers.map((dev) => (
                    <FilterPill key={dev} active={devFilter === dev} onClick={() => setDevFilter(devFilter === dev ? "all" : dev)}>
                      {dev}
                    </FilterPill>
                  ))}
                </div>
              )}
              <div className="flex gap-2 px-4 pt-1 pb-2.5 overflow-x-auto no-scrollbar">
                <FilterPill active={stageFilter === "all"} onClick={() => setStageFilter("all")}>All Stages</FilterPill>
                {STAGES.map((s) => (
                  <FilterPill key={s.id} active={stageFilter === s.id} onClick={() => setStageFilter(stageFilter === s.id ? "all" : s.id)}>
                    {s.label}
                  </FilterPill>
                ))}
              </div>
            </div>
          )}

          {/* ── Saving toast ── */}
          {saving.size > 0 && (
            <div className="modal-backdrop-enter fixed top-4 right-4 z-50 flex items-center gap-1.5 bg-gray-900 text-white text-xs px-3 py-1.5 rounded-full shadow-lg pointer-events-none">
              <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
              Saving
            </div>
          )}

          {/* ── Empty state ── */}
          {deals.length === 0 && (
            <div className="flex flex-col items-center justify-center py-24 px-6 text-center">
              <div className="w-16 h-16 rounded-2xl bg-[var(--ds-brand-softer)] flex items-center justify-center mb-5">
                <svg className="w-7 h-7 text-[var(--ds-brand-medium)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zm0 9.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zm9.75-9.75A2.25 2.25 0 0115.75 3.75H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zm0 9.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
                </svg>
              </div>
              <h2 className="text-lg font-bold text-gray-900">Your pipeline is empty</h2>
              <p className="text-sm text-gray-500 mt-1.5 mb-6 max-w-[260px]">
                Add your first client to start tracking deals across all stages
              </p>
              <button onClick={() => setShowAddDeal(true)}
                className="text-white text-sm font-semibold px-5 py-2.5 rounded-xl active:scale-[0.97] transition-[transform,background-color] duration-150" style={{ background: "var(--ds-brand)" }}>
                + Add your first deal
              </button>
            </div>
          )}

          {/* ── Filtered empty ── */}
          {deals.length > 0 && visibleDeals.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
              <p className="text-sm font-medium text-gray-500">No deals match your search</p>
              <button onClick={() => { setDevFilter("all"); setStageFilter("all"); setSearchQuery(""); }}
                className="mt-3 text-sm text-[var(--ds-brand)] hover:underline">
                Clear filters
              </button>
            </div>
          )}

          {/* ── Board skeleton (SSR) ── */}
          {deals.length > 0 && !mounted && (
            <div className="p-5 lg:px-6">
              <div className="flex gap-4 overflow-x-auto pb-6 px-1">
                {STAGES.map((stage) => (
                  <div key={stage.id} className="flex flex-col min-w-[260px] max-w-[260px] shrink-0 lg:flex-1 lg:min-w-[150px] lg:max-w-none">
                    <div className="flex items-center gap-2 mb-3 px-1">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: stageDotColor(stage.id) }} />
                      <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wide truncate">{stage.label}</h3>
                      <span className="ml-auto text-xs font-medium text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded-full">
                        {dealsByStage(stage.id).length}
                      </span>
                    </div>
                    <div className="flex-1 flex flex-col gap-2.5 rounded-2xl p-2.5 min-h-[120px] bg-gray-100/60">
                      {dealsByStage(stage.id).map((deal) => (
                        <div key={deal.id} className="bg-white rounded-xl border border-gray-200 p-3.5 shadow-sm">
                          <p className="font-semibold text-sm text-gray-900 truncate">{deal.clientName}</p>
                          {deal.property && <p className="text-xs text-gray-500 mt-1 truncate">{deal.property}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── Live board ── */}
          {deals.length > 0 && mounted && (
            <div className="p-5 lg:px-6">
              <DndContext sensors={sensors} collisionDetection={closestCorners}
                onDragStart={handleDragStart} onDragOver={handleDragOver} onDragEnd={handleDragEnd}>
                <div className="flex gap-4 overflow-x-auto pb-6 px-1 snap-x snap-mandatory md:snap-none">
                  {STAGES.map((stage) => (
                    <div key={stage.id} className="snap-start">
                      <Column
                        stage={stage}
                        deals={dealsByStage(stage.id)}
                        onDelete={(id) => setDealToDelete(deals.find((d) => d.id === id) ?? null)}
                        onArchive={handleArchive}
                        onMarkContacted={handleMarkContacted}
                        searchQuery={searchQuery}
                        overdueDealIds={overdueDealIds}
                      />
                    </div>
                  ))}
                </div>
                <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }}>
                  {activeDeal ? <DealCard deal={activeDeal} isDragging /> : null}
                </DragOverlay>
              </DndContext>
            </div>
          )}

          {/* ── FAB (mobile) ── */}
          <button
            onClick={() => setShowAddDeal(true)}
            className="fixed bottom-20 right-4 z-40 w-14 h-14 rounded-2xl text-white shadow-lg flex items-center justify-center active:scale-[0.93] transition-[transform,background-color,box-shadow] duration-150 md:hidden" style={{ background: "linear-gradient(180deg,var(--ds-brand) 0%,var(--ds-brand-strong) 100%)" }}
            aria-label="Add deal"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          </button>
        </>
      )}

      {/* ── Modals ── */}
      {showAddDeal && <AddDealModal onClose={() => setShowAddDeal(false)} onDealAdded={handleDealAdded} />}
      {showFollowUpModal && <SoftUpgradeModal onClose={() => setShowFollowUpModal(false)} />}
      {dealToDelete && (
        <DeleteDealModal
          clientName={dealToDelete.clientName}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDealToDelete(null)}
        />
      )}
      {perDealPrompt && (
        <PerDealPrompt
          dealName={perDealPrompt.dealName}
          checkoutUrl={perDealPrompt.checkoutUrl}
          onClose={() => setPerDealPrompt(null)}
        />
      )}
      {turnedOverCelebration && (
        <TurnedOverCelebration
          dealName={turnedOverCelebration.dealName}
          unitPrice={turnedOverCelebration.unitPrice}
          onClose={() => setTurnedOverCelebration(null)}
        />
      )}
    </>
  );
}
