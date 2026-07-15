"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { DealDetail } from "@/types/deal-detail";
import { STAGES, type StageId } from "@/types/deals";
import ContactSection from "@/components/deals/ContactSection";
import DocumentTracker from "@/components/deals/DocumentTracker";
import CommissionCalc from "@/components/deals/CommissionCalc";
import InteractionLog from "@/components/deals/InteractionLog";
import BlurGate from "@/components/ui/BlurGate";
import SoftUpgradeModal from "@/components/ui/SoftUpgradeModal";
import TurnedOverCelebration from "@/components/pipeline/TurnedOverCelebration";
import TabBar from "@/components/ui/TabBar";
import { Icon } from "@/components/ui/Icon";
import { stageDotColor } from "@/components/ui/StageDot";

const TABS = [
  { id: "overview",    label: "Overview"  },
  { id: "documents",  label: "Docs"       },
  { id: "commission", label: "Commission" },
  { id: "activity",   label: "Activity"   },
] as const;

type TabId = (typeof TABS)[number]["id"];

function daysInStage(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}

function StageCounter({ iso, stageLabel }: { iso: string; stageLabel: string }) {
  const days = daysInStage(iso);
  const color = days < 7 ? "var(--ds-success-text)" : days <= 14 ? "var(--ds-warning-text)" : "var(--ds-danger-text)";
  return (
    <span className="text-xs font-medium" style={{ color }}>
      In {stageLabel} for {days === 0 ? "today" : days === 1 ? "1 day" : `${days} days`}
    </span>
  );
}

interface Props {
  deal: DealDetail;
  initialActivity?: unknown[];
  isFree?: boolean;
}

export default function DealDetailView({ deal, isFree = false }: Props) {
  const router = useRouter();
  const [tab, setTab]                     = useState<TabId>("overview");
  const contentRef = useRef<HTMLDivElement>(null);
  const [currentStage, setCurrentStage]   = useState<StageId>(deal.stage as StageId);
  const [stageChangedAt, setStageChangedAt] = useState(deal.lastStageChange);
  const [stageLoading, setStageLoading]   = useState(false);
  const [stageError, setStageError]       = useState("");
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [menuOpen, setMenuOpen]           = useState(false);
  const [duplicating, setDuplicating]     = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const stageMeta = STAGES.find((s) => s.id === currentStage);

  // Close menu on outside click
  useEffect(() => {
    if (!menuOpen) return;
    function handler(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [menuOpen]);

  // ── Stage change ──────────────────────────────────────────────────────────
  async function handleStageChange(newStage: StageId) {
    if (newStage === currentStage || stageLoading) return;
    const prevStage = currentStage;
    setCurrentStage(newStage);
    setStageError("");
    setStageLoading(true);
    try {
      const res = await fetch(`/api/deals/${deal.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage: newStage }),
      });
      if (!res.ok) throw new Error("Failed to update stage");
      setStageChangedAt(new Date().toISOString());
      if (newStage === "turned_over") setShowCelebration(true);
      const prevLabel = STAGES.find((s) => s.id === prevStage)?.label ?? prevStage;
      const newLabel  = STAGES.find((s) => s.id === newStage)?.label  ?? newStage;
      await fetch(`/api/deals/${deal.id}/activity`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "stage_change", text: `Moved: ${prevLabel} → ${newLabel}` }),
      });
    } catch {
      setCurrentStage(prevStage);
      setStageError("Couldn't update stage. Try again.");
    } finally {
      setStageLoading(false);
    }
  }

  // ── Inline field update ───────────────────────────────────────────────────
  async function handleUpdateDeal(fields: Record<string, unknown>) {
    const res = await fetch(`/api/deals/${deal.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fields),
    });
    if (!res.ok) throw new Error("Failed to update");
  }

  // ── Duplicate deal ────────────────────────────────────────────────────────
  async function handleDuplicate() {
    setDuplicating(true);
    setMenuOpen(false);
    try {
      const res = await fetch(`/api/deals/${deal.id}/duplicate`, { method: "POST" });
      if (!res.ok) throw new Error("Failed");
      const newDeal = await res.json();
      router.push(`/dashboard/deals/${newDeal.id}`);
    } catch {
      alert("Couldn't duplicate deal. Try again.");
    } finally {
      setDuplicating(false);
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen" style={{ background: "var(--ds-bg-soft)" }}>
      {/* Sticky header + tabs */}
      <div className="sticky top-0 z-20" style={{ background: "var(--ds-bg)", borderBottom: "1px solid var(--ds-border)" }}>
        <div className="max-w-3xl mx-auto px-4 pt-4 pb-0">
          {/* Back + stage badge + menu */}
          <div className="flex items-center gap-3 mb-2">
            <button
              onClick={() => {
                // A deal can be opened from Pipeline, Contacts, a contact's
                // deal list, the Command Center, or a Broker agent view —
                // there's no single correct parent, so return to wherever
                // the agent actually came from. Only deep-links (no in-app
                // history) fall back to Pipeline.
                if (window.history.length > 1) router.back();
                else router.push("/dashboard/pipeline");
              }}
              className="transition-colors p-1 -ml-1 cursor-pointer" style={{ color: "var(--ds-text-subtle)" }} aria-label="Back">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
              </svg>
            </button>
            {stageMeta && (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full text-white" style={{ background: stageDotColor(currentStage) }}>
                {stageMeta.label}
              </span>
            )}
            {stageLoading && <span className="text-xs animate-pulse" style={{ color: "var(--ds-text-subtle)" }}>Saving…</span>}

            {/* Days-in-stage counter */}
            {stageMeta && !stageLoading && (
              <StageCounter iso={stageChangedAt} stageLabel={stageMeta.label} />
            )}

            {/* Deal menu (⋯) */}
            <div className="ml-auto relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-colors"
                style={{ color: "var(--ds-text-subtle)" }}
                aria-label="Deal options"
              >
                <Icon name="dots" size={16} />
              </button>
              {menuOpen && (
                <div
                  className="absolute right-0 top-9 z-50 w-44 py-1 overflow-hidden"
                  style={{ background: "var(--ds-bg)", border: "1px solid var(--ds-border)", borderRadius: "var(--ds-radius-base)", boxShadow: "var(--shadow-lg)" }}
                >
                  <button
                    onClick={handleDuplicate}
                    disabled={duplicating}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors disabled:opacity-50 pointer-fine:hover:bg-[var(--ds-bg-medium)]"
                    style={{ color: "var(--ds-text-body)" }}
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="var(--ds-text-subtle)" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    {duplicating ? "Duplicating…" : "Duplicate Deal"}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Client name + property */}
          <div className="mb-2">
            <h1 className="text-xl font-bold" style={{ color: "var(--ds-text-heading)" }}>{deal.contact.name}</h1>
            <p className="text-sm mt-0.5" style={{ color: "var(--ds-text-subtle)" }}>
              {[deal.project, deal.unitNo, deal.developer].filter(Boolean).join(" · ")}
            </p>
          </div>

          {/* Tabs */}
          <TabBar
            tabs={TABS.map((t) => ({ id: t.id, label: t.label }))}
            active={tab}
            onChange={(id) => { setTab(id); window.scrollTo({ top: 0, behavior: "instant" }); }}
          />
        </div>
      </div>

      {/* Tab content */}
      <div className="max-w-3xl mx-auto px-4 py-5 space-y-4">

        {/* ── Overview ── */}
        {tab === "overview" && (
          <div key="overview" className="tab-panel">
            {/* Stage picker */}
            <div className="rounded-2xl border p-4" style={{ background: "var(--ds-bg)", borderColor: "var(--ds-border)" }}>
              <p className="text-xs font-semibold uppercase tracking-wide mb-3" style={{ color: "var(--ds-text-subtle)" }}>Move Stage</p>
              {stageError && <p className="text-xs mb-2" style={{ color: "var(--ds-danger-text)" }}>{stageError}</p>}
              <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 pb-1">
                {STAGES.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => handleStageChange(s.id)}
                    disabled={stageLoading}
                    className="shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full border transition-all active:scale-95"
                    style={
                      s.id === currentStage
                        ? { background: stageDotColor(s.id), color: "#fff", borderColor: "transparent" }
                        : { borderColor: "var(--ds-border)", color: "var(--ds-text-body)", background: "var(--ds-bg)" }
                    }
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <ContactSection
              dealId={deal.id}
              contact={deal.contact}
              developer={deal.developer}
              project={deal.project}
              propertyType={deal.propertyType}
              unitType={deal.unitType}
              floorLevel={deal.floorLevel}
              unitNo={deal.unitNo}
              unitPrice={deal.unitPrice}
              financingType={deal.financingType}
              reservationFee={deal.reservationFee}
              notes={deal.notes}
              towerName={deal.towerName}
              parkingIncluded={deal.parkingIncluded}
              lotAreaSqm={deal.lotAreaSqm}
              floorAreaSqm={deal.floorAreaSqm}
              bedrooms={deal.bedrooms}
              bathrooms={deal.bathrooms}
              storeys={deal.storeys}
              pricePerSqm={deal.pricePerSqm}
              lotClassification={deal.lotClassification}
              cornerLot={deal.cornerLot}
              tctCct={deal.tctCct}
              blockNo={deal.blockNo}
              onUpdate={handleUpdateDeal}
            />
          </div>
        )}

        {/* ── Documents ── */}
        {tab === "documents" && (
          <div key="documents" className="tab-panel">
            {isFree ? (
              <BlurGate banner="Stay on top of every requirement. Unlock with Solo." onUnlock={() => setShowUpgradeModal(true)}>
                <DocumentTracker dealId={deal.id} />
              </BlurGate>
            ) : (
              <DocumentTracker dealId={deal.id} />
            )}
          </div>
        )}

        {/* ── Commission ── */}
        {tab === "commission" && (
          <div key="commission" className="tab-panel">
            <CommissionCalc defaultUnitPrice={deal.unitPrice} developer={deal.developer} />
          </div>
        )}

        {/* ── Activity ── */}
        {tab === "activity" && (
          <div key="activity" className="tab-panel">
            <InteractionLog dealId={deal.id} />
          </div>
        )}
      </div>

      {showUpgradeModal && <SoftUpgradeModal onClose={() => setShowUpgradeModal(false)} />}
      {showCelebration && (
        <TurnedOverCelebration
          dealName={deal.contact.name}
          unitPrice={deal.unitPrice}
          developer={deal.developer}
          onClose={() => setShowCelebration(false)}
        />
      )}
    </div>
  );
}
