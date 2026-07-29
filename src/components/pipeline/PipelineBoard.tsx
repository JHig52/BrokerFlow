"use client";

import { useState, useCallback, useRef, useEffect, useMemo, useSyncExternalStore } from "react";
import {
  DndContext, DragOverlay, PointerSensor, TouchSensor, KeyboardSensor,
  useSensor, useSensors, closestCorners,
  type DragStartEvent, type DragOverEvent, type DragEndEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { STAGES, type Deal, type StageId } from "@/types/deals";
import { isLocalDateDueOrPast } from "@/lib/date";
import { stageDotColor } from "@/components/ui/StageDot";
import SummaryStrip from "./SummaryStrip";
import PipelineToolbar, { type SortKey } from "./PipelineToolbar";
import Column from "./Column";
import DealCard from "./DealCard";
import AddDealModal from "./AddDealModal";
import DeleteDealModal from "./DeleteDealModal";
import TurnedOverCelebration from "./TurnedOverCelebration";
import { useToast } from "@/components/ui/ToastProvider";
import { useDashboardData } from "@/components/providers/DashboardDataProvider";

const CACHE_KEY = "brokerflow_pipeline_v1";

const emptySubscribe = () => () => {};
function useMounted() {
  return useSyncExternalStore(emptySubscribe, () => true, () => false);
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
    contactId:       row.contact_id ?? undefined,
  };
}

function formatPHP(n: number) {
  if (n >= 1_000_000) return `₱${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `₱${(n / 1_000).toFixed(0)}K`;
  return `₱${n.toLocaleString("en-PH")}`;
}

interface Props {
  initialDeals: Deal[];
  /**
   * True when the server-side deal query failed. Without this the board cannot
   * tell "you have no deals" from "we could not read your deals", and silently
   * renders the second as the first.
   */
  loadFailed?: boolean;
}

export default function PipelineBoard({ initialDeals, loadFailed = false }: Props) {
  const [deals, setDeals]               = useState<Deal[]>(initialDeals);
  const [activeId, setActiveId]         = useState<string | null>(null);
  const [saving, setSaving]             = useState<Set<string>>(new Set());
  const [showAddDeal, setShowAddDeal]   = useState(false);
  const [isOffline, setIsOffline]       = useState(false);
  const [devFilter, setDevFilter]       = useState("all");
  const [stageFilter, setStageFilter]   = useState<StageId | "all">("all");
  const [searchQuery, setSearchQuery]   = useState("");
  const [sortKey, setSortKey]           = useState<SortKey>("date_added");
  const [turnedOverCelebration, setTurnedOverCelebration] = useState<{ dealName: string; unitPrice?: number } | null>(null);
  const [dealToDelete, setDealToDelete] = useState<Deal | null>(null);
  const [view, setView]                 = useState<"board" | "archived">("board");
  const [archivedDeals, setArchivedDeals] = useState<Deal[]>([]);
  const [archivedLoading, setArchivedLoading] = useState(false);
  const mounted = useMounted();

  // ── Overdue deal IDs (for orange dot on deal cards) ──────────────────────
  const { followUps } = useDashboardData();
  const { toast } = useToast();
  const overdueDealIds = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return new Set(
      followUps
        .filter((f) => {
          if (f.reason !== "next_action") return false;
          if (!f.next_action_date) return false;
          return isLocalDateDueOrPast(f.next_action_date, today);
        })
        .map((f) => f.id)
    );
  }, [followUps]);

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

  // Once the agent has touched search/filter/sort, card mounts caused by the
  // list changing (including clearing back to "all") get an entrance fade —
  // never on first paint, and never while a drag is in progress (would
  // fight the DragOverlay's own drop animation).
  //
  // This is a latch derived from existing state, not a synchronisation with
  // anything external, so it is adjusted during render rather than in an
  // effect — React's documented "adjusting state when props change" pattern.
  // Doing it in an effect cost an extra render pass on every filter change and
  // tripped react-hooks/set-state-in-effect.
  const isFiltering =
    !!searchQuery.trim() || devFilter !== "all" || stageFilter !== "all" || sortKey !== "date_added";
  const [everFiltered, setEverFiltered] = useState(false);
  if (isFiltering && !everFiltered) setEverFiltered(true);
  const animateCardEntrance = everFiltered && activeId === null;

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
      // Re-apply the optimistic move so a Retry (which runs after rollback)
      // puts the card back in the correct column without a full-page refresh.
      setDeals((prev) => prev.map((d) => (d.id === id ? { ...d, stage } : d)));
      if (stage === "turned_over") {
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
      toast({
        message: "Couldn't move the deal. Try again.",
        variant: "error",
        action: { label: "Retry", onClick: () => persistStage(id, stage, prevStage) },
      });
    } finally {
      setSaving((s) => { const n = new Set(s); n.delete(id); return n; });
    }
  }, [toast]);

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
    const deal = dealToDelete;
    const res = await fetch(`/api/deals/${deal.id}`, { method: "DELETE" });
    if (res.ok) {
      setDeals((prev) => prev.filter((d) => d.id !== deal.id));
      setDealToDelete(null);
    } else {
      toast({
        message: "Couldn't delete the deal. Try again.",
        variant: "error",
        action: { label: "Retry", onClick: () => handleDeleteConfirm() },
      });
    }
  }

  async function handleArchive(id: string) {
    const res = await fetch(`/api/deals/${id}/archive`, { method: "POST" });
    if (res.ok) {
      setDeals((prev) => prev.filter((d) => d.id !== id));
    } else {
      toast({
        message: "Couldn't archive the deal. Try again.",
        variant: "error",
        action: { label: "Retry", onClick: () => handleArchive(id) },
      });
    }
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
      <div
        className="px-4 lg:px-8 pt-8 lg:pt-6 pb-3 lg:pb-4 sticky top-0 z-20"
        style={{ background: "var(--ds-bg)", borderBottom: "1px solid var(--ds-border)" }}
      >
        <div className="flex items-end lg:items-start justify-between gap-4">
          <div>
            {/* Eyebrow — hidden on desktop where sidebar provides context */}
            <p
              className="uppercase leading-none mb-1 lg:hidden"
              style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--tracking-widest)", color: "var(--ds-text-subtle)" }}
            >
              BrokerFlow
            </p>
            <div className="flex items-center gap-2">
              <h1 className="leading-none" style={{ font: "var(--text-h1)", letterSpacing: "var(--tracking-tight)", color: "var(--ds-text-heading)" }}>Pipeline</h1>
              {isOffline && (
                <span
                  className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                  style={{ color: "var(--ds-warning-text)", background: "var(--ds-warning-bg)", border: "1px solid var(--ds-warning-border)" }}
                >
                  Offline
                </span>
              )}
            </div>

            {loadFailed && (
              <p
                role="alert"
                className="text-xs mt-1.5 px-2 py-1.5 rounded-md"
                style={{ color: "var(--ds-danger-text)", background: "var(--ds-danger-bg)", border: "1px solid var(--ds-danger-border)" }}
              >
                Couldn&apos;t load your deals. This is a connection problem, not an empty
                pipeline — refresh to try again.
              </p>
            )}
            <p className="text-xs mt-1" style={{ color: "var(--ds-text-subtle)" }}>
              {hasFilters
                ? `${visibleDeals.length} of ${deals.length} deal${deals.length !== 1 ? "s" : ""}`
                : `${deals.length} deal${deals.length !== 1 ? "s" : ""}`}
              {summaryMetrics.totalValue > 0 && !hasFilters && (
                <span className="ml-1.5 font-semibold" style={{ color: "var(--ds-brand)" }}>· {formatPHP(summaryMetrics.totalValue)}</span>
              )}
            </p>

          </div>

          <div className="flex items-center gap-2 pb-0.5 shrink-0">
            {/* Archived tab toggle */}
            <button
              onClick={() => {
                if (view === "board") { setView("archived"); loadArchived(); }
                else setView("board");
              }}
              className="text-xs font-semibold px-3 rounded-full border transition-colors"
              style={{
                minHeight: "var(--touch-target-min)",
                background: view === "archived" ? "var(--ds-brand-soft)" : "transparent",
                borderColor: view === "archived" ? "var(--ds-brand)" : "var(--ds-border)",
                color: view === "archived" ? "var(--ds-brand)" : "var(--ds-text-body)",
              }}
            >
              {view === "archived" ? "← Board" : "Archived"}
            </button>

            {hasFilters && view === "board" && (
              <button onClick={() => { setDevFilter("all"); setStageFilter("all"); setSearchQuery(""); }}
                className="text-xs font-semibold underline underline-offset-2 pointer-fine:hover:text-[var(--ds-brand-strong)]"
                style={{ color: "var(--ds-brand)", minHeight: "var(--touch-target-min)" }}>
                Clear
              </button>
            )}

            {/* Add Deal button */}
            {view === "board" && (
              <button onClick={() => setShowAddDeal(true)}
                className="flex items-center text-sm font-bold text-white px-4 rounded-xl active:scale-[0.97] transition-[transform,background-color] duration-150"
                style={{ background: "var(--ds-brand)", minHeight: "var(--touch-target-min)" }}>
                + Add Deal
              </button>
            )}
          </div>
        </div>

        {/* ── Toolbar + summary — one reflowing unit, nested in the sticky header so it stays visible on scroll at every width (Task 5.2) ── */}
        {view === "board" && deals.length > 0 && (
          <div className="mt-3 pt-3 -mx-4 lg:-mx-8 px-4 lg:px-8" style={{ borderTop: "1px solid var(--ds-border)" }}>
            <SummaryStrip
              active={activeDealCount}
              pipelineValue={formatPHP(summaryMetrics.totalValue)}
              followUp={summaryMetrics.staleCount}
              closed={summaryMetrics.closedThisMonth}
            />
            <div className="mt-2.5 lg:mt-3">
              <PipelineToolbar
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                sortKey={sortKey}
                onSortChange={setSortKey}
                developers={developers}
                devFilter={devFilter}
                onDevFilterChange={setDevFilter}
                stageFilter={stageFilter}
                onStageFilterChange={setStageFilter}
              />
            </div>
          </div>
        )}
      </div>{/* ── /Header ── */}

      {/* ── Archived view ── */}
      {view === "archived" && (
        <div className="max-w-2xl mx-auto px-4 py-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 style={{ font: "var(--text-h2)", letterSpacing: "var(--tracking-tight)", color: "var(--ds-text-heading)" }}>Archived Deals</h2>
            <p className="text-xs" style={{ color: "var(--ds-text-subtle)" }}>{archivedDeals.length} deal{archivedDeals.length !== 1 ? "s" : ""}</p>
          </div>
          {archivedLoading ? (
            <div className="text-sm text-center py-10" style={{ color: "var(--ds-text-subtle)" }}>Loading…</div>
          ) : archivedDeals.length === 0 ? (
            <div className="text-sm text-center py-10" style={{ color: "var(--ds-text-subtle)" }}>No archived deals.</div>
          ) : (
            archivedDeals.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between rounded-xl px-4 py-3 gap-3"
                style={{ background: "var(--ds-bg)", border: "1px solid var(--ds-border)" }}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: "var(--ds-text-heading)" }}>{d.clientName}</p>
                  <p className="text-xs truncate mt-0.5" style={{ color: "var(--ds-text-subtle)" }}>{d.property || d.developer}</p>
                </div>
                <button onClick={() => handleRestore(d.id)}
                  className="shrink-0 text-xs font-semibold px-3 rounded-full transition-colors pointer-fine:hover:bg-[var(--ds-brand-softer)]"
                  style={{ color: "var(--ds-brand)", border: "1px solid var(--ds-brand-medium)", minHeight: "var(--touch-target-min)" }}>
                  Restore
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {view === "board" && (
        <>
          {/* ── Saving toast ── */}
          {saving.size > 0 && (
            <div
              className="modal-backdrop-enter fixed top-4 right-4 z-50 flex items-center gap-1.5 text-white text-xs px-3 py-1.5 rounded-full shadow-lg pointer-events-none"
              style={{ background: "var(--ds-text-heading)" }}
            >
              <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
              Saving
            </div>
          )}

          {/* ── Empty state ──
              Suppressed when the load failed: "Your pipeline is empty / Add your
              first client" is actively false in that case, and telling an agent
              with a live book that they have no deals is the exact failure this
              whole change exists to prevent. The error banner speaks instead. */}
          {deals.length === 0 && !loadFailed && (
            <div className="flex flex-col items-center justify-center py-24 px-6 text-center">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5" style={{ background: "var(--ds-brand-softer)" }}>
                <svg className="w-7 h-7" style={{ color: "var(--ds-brand-medium)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zm0 9.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zm9.75-9.75A2.25 2.25 0 0115.75 3.75H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zm0 9.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
                </svg>
              </div>
              <h2 style={{ font: "var(--text-h2)", letterSpacing: "var(--tracking-tight)", color: "var(--ds-text-heading)" }}>Your pipeline is empty</h2>
              <p className="text-sm mt-1.5 mb-6 max-w-[260px]" style={{ color: "var(--ds-text-body)" }}>
                Add your first client to start tracking deals across all stages
              </p>
              <button onClick={() => setShowAddDeal(true)}
                className="flex items-center text-white text-sm font-semibold px-5 rounded-xl active:scale-[0.97] transition-[transform,background-color] duration-150"
                style={{ background: "var(--ds-brand)", minHeight: "var(--touch-target-min)" }}>
                + Add your first deal
              </button>
            </div>
          )}

          {/* ── Filtered empty ── */}
          {deals.length > 0 && visibleDeals.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
              <p className="text-sm font-medium" style={{ color: "var(--ds-text-body)" }}>No deals match your search</p>
              <button onClick={() => { setDevFilter("all"); setStageFilter("all"); setSearchQuery(""); }}
                className="mt-3 text-sm underline underline-offset-2 pointer-fine:hover:text-[var(--ds-brand-strong)]"
                style={{ color: "var(--ds-brand)", minHeight: "var(--touch-target-min)" }}>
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
                      <h3 className="uppercase truncate" style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--tracking-widest)", color: "var(--ds-text-body)" }}>{stage.label}</h3>
                      <span className="ml-auto text-xs font-medium px-1.5 py-0.5 rounded-full" style={{ color: "var(--ds-text-subtle)", background: "var(--ds-bg-medium)" }}>
                        {dealsByStage(stage.id).length}
                      </span>
                    </div>
                    <div className="flex-1 flex flex-col gap-2.5 rounded-2xl p-2.5 min-h-[120px]" style={{ background: "var(--ds-bg-medium)" }}>
                      {dealsByStage(stage.id).map((deal) => (
                        <div key={deal.id} className="rounded-xl p-3.5" style={{ background: "var(--ds-bg)", border: "1px solid var(--ds-border)", boxShadow: "var(--shadow-xs)" }}>
                          <p className="font-semibold text-sm truncate" style={{ color: "var(--ds-text-heading)" }}>{deal.clientName}</p>
                          {deal.property && <p className="text-xs mt-1 truncate" style={{ color: "var(--ds-text-body)" }}>{deal.property}</p>}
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
                        animateEntrance={animateCardEntrance}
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

          {/* ── FAB (mobile) — rounded-full to match the shared shell FAB's shape (src/components/layout/FAB.tsx) ── */}
          <button
            onClick={() => setShowAddDeal(true)}
            className="fixed bottom-20 right-4 z-40 w-14 h-14 rounded-full text-white shadow-lg flex items-center justify-center active:scale-[0.93] transition-[transform,background-color,box-shadow] duration-150 lg:hidden" style={{ background: "var(--ds-brand)" }}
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
      {dealToDelete && (
        <DeleteDealModal
          clientName={dealToDelete.clientName}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDealToDelete(null)}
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
