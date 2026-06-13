"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { DealDetail, ActivityEntry } from "@/types/deal-detail";
import { STAGES, type StageId } from "@/types/deals";
import ContactSection from "@/components/deals/ContactSection";
import DocumentChecklist from "@/components/deals/DocumentChecklist";
import CommissionCalc from "@/components/deals/CommissionCalc";
import ActivityLog from "@/components/deals/ActivityLog";
import BlurGate from "@/components/ui/BlurGate";
import SoftUpgradeModal from "@/components/ui/SoftUpgradeModal";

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
  const color = days < 7 ? "text-green-600" : days <= 14 ? "text-amber-500" : "text-red-500";
  return (
    <span className={`text-xs font-medium ${color}`}>
      In {stageLabel} for {days === 0 ? "today" : days === 1 ? "1 day" : `${days} days`}
    </span>
  );
}

interface Props {
  deal: DealDetail;
  initialActivity: ActivityEntry[];
  isFree?: boolean;
}

export default function DealDetailView({ deal, initialActivity, isFree = false }: Props) {
  const router = useRouter();
  const [tab, setTab]                     = useState<TabId>("overview");
  const [activity, setActivity]           = useState<ActivityEntry[]>(initialActivity);
  const [noteText, setNoteText]           = useState("");
  const [noteLoading, setNoteLoading]     = useState(false);
  const [noteError, setNoteError]         = useState("");
  const [currentStage, setCurrentStage]   = useState<StageId>(deal.stage as StageId);
  const [stageChangedAt, setStageChangedAt] = useState(deal.lastStageChange);
  const [stageLoading, setStageLoading]   = useState(false);
  const [stageError, setStageError]       = useState("");
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [menuOpen, setMenuOpen]           = useState(false);
  const [duplicating, setDuplicating]     = useState(false);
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
      setStageChangedAt(new Date().toISOString()); // reset days counter
      const prevLabel = STAGES.find((s) => s.id === prevStage)?.label ?? prevStage;
      const newLabel  = STAGES.find((s) => s.id === newStage)?.label  ?? newStage;
      const entry = await fetch(`/api/deals/${deal.id}/activity`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "stage_change", text: `Moved: ${prevLabel} → ${newLabel}` }),
      }).then((r) => r.json());
      setActivity((prev) => [{ id: entry.id, type: entry.type, text: entry.text, at: entry.created_at, by: "You" }, ...prev]);
    } catch {
      setCurrentStage(prevStage);
      setStageError("Couldn't update stage — try again");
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

  // ── Document checklist save ───────────────────────────────────────────────
  async function handleDocChange(checkedDocs: string[], docLabel: string, checked: boolean) {
    const res = await fetch(`/api/deals/${deal.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ checked_docs: checkedDocs }),
    });
    if (!res.ok) throw new Error("Failed to save documents");
    try {
      const entry = await fetch(`/api/deals/${deal.id}/activity`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "doc_received", text: checked ? `Received: ${docLabel}` : `Unmarked: ${docLabel}` }),
      }).then((r) => r.json());
      setActivity((prev) => [{ id: entry.id, type: entry.type, text: entry.text, at: entry.created_at, by: "You" }, ...prev]);
    } catch {}
  }

  // ── Manual note ───────────────────────────────────────────────────────────
  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    const text = noteText.trim();
    if (!text) return;
    setNoteError("");
    setNoteLoading(true);
    try {
      const res = await fetch(`/api/deals/${deal.id}/activity`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "note", text }),
      });
      if (!res.ok) throw new Error("Failed to save note");
      const entry = await res.json();
      setActivity((prev) => [{ id: entry.id, type: entry.type, text: entry.text, at: entry.created_at, by: "You" }, ...prev]);
      setNoteText("");
    } catch {
      setNoteError("Couldn't save note — try again");
    } finally {
      setNoteLoading(false);
    }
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
      alert("Couldn't duplicate deal — try again.");
    } finally {
      setDuplicating(false);
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sticky header + tabs */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-20">
        <div className="max-w-3xl mx-auto px-4 pt-4 pb-0">
          {/* Back + stage badge + menu */}
          <div className="flex items-center gap-3 mb-2">
            <Link href="/dashboard/pipeline"
              className="text-gray-400 hover:text-gray-600 transition-colors p-1 -ml-1" aria-label="Back">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
              </svg>
            </Link>
            {stageMeta && (
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full text-white ${stageMeta.color}`}>
                {stageMeta.label}
              </span>
            )}
            {stageLoading && <span className="text-xs text-gray-400 animate-pulse">Saving…</span>}

            {/* Days-in-stage counter */}
            {stageMeta && !stageLoading && (
              <StageCounter iso={stageChangedAt} stageLabel={stageMeta.label} />
            )}

            {/* Deal menu (⋯) */}
            <div className="ml-auto relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                aria-label="Deal options"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                </svg>
              </button>
              {menuOpen && (
                <div className="dropdown-menu absolute right-0 top-9 z-50 w-44 bg-white rounded-xl shadow-lg border border-gray-100 py-1 overflow-hidden">
                  <button
                    onClick={handleDuplicate}
                    disabled={duplicating}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
                  >
                    <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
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
            <h1 className="text-xl font-bold text-gray-900">{deal.contact.name}</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              {[deal.project, deal.unitNo, deal.developer].filter(Boolean).join(" · ")}
            </p>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 overflow-x-auto -mx-1 px-1 no-scrollbar">
            {TABS.map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`shrink-0 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                  tab === t.id ? "border-blue-600 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700"
                }`}>
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tab content */}
      <div className="max-w-3xl mx-auto px-4 py-5 space-y-4">

        {/* ── Overview ── */}
        {tab === "overview" && (
          <div key="overview" className="tab-panel">
            {/* Stage picker */}
            <div className="bg-white rounded-2xl border border-gray-200 p-4">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Move Stage</p>
              {stageError && <p className="text-xs text-red-500 mb-2">{stageError}</p>}
              <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 pb-1">
                {STAGES.map((s) => (
                  <button key={s.id} onClick={() => handleStageChange(s.id)} disabled={stageLoading}
                    className={`shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full border transition-all active:scale-95 ${
                      s.id === currentStage
                        ? `${s.color} text-white border-transparent`
                        : "border-gray-200 text-gray-600 hover:border-gray-300 bg-white"
                    }`}>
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
              <BlurGate banner="Stay on top of every requirement — unlock with Solo" onUnlock={() => setShowUpgradeModal(true)}>
                <DocumentChecklist financingType={deal.financingType} initialChecked={deal.checkedDocs} dealId={deal.id} onSave={handleDocChange} />
              </BlurGate>
            ) : (
              <DocumentChecklist financingType={deal.financingType} initialChecked={deal.checkedDocs} dealId={deal.id} onSave={handleDocChange} />
            )}
          </div>
        )}

        {/* ── Commission ── */}
        {tab === "commission" && (
          <div key="commission" className="tab-panel">
            {isFree ? (
              <BlurGate banner="Know exactly what you're taking home — unlock with Solo" onUnlock={() => setShowUpgradeModal(true)}>
                <CommissionCalc defaultUnitPrice={deal.unitPrice} />
              </BlurGate>
            ) : (
              <CommissionCalc defaultUnitPrice={deal.unitPrice} />
            )}
          </div>
        )}

        {/* ── Activity ── */}
        {tab === "activity" && (
          <div key="activity" className="tab-panel">
          {isFree ? (
            <BlurGate banner="Keep a clear record of every interaction — unlock with Solo" onUnlock={() => setShowUpgradeModal(true)}>
              <div className="space-y-4">
                <div className="bg-white rounded-2xl border border-gray-200 p-4">
                  <div className="w-full h-16 bg-gray-50 rounded-lg" />
                  <div className="flex justify-end mt-2 pt-2 border-t border-gray-100">
                    <div className="h-7 w-20 bg-blue-100 rounded-lg" />
                  </div>
                </div>
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex gap-3">
                      <div className="w-2 h-2 mt-1.5 rounded-full bg-gray-200 shrink-0" />
                      <div className="flex-1 space-y-1">
                        <div className="h-3 bg-gray-200 rounded w-3/4" />
                        <div className="h-2.5 bg-gray-100 rounded w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </BlurGate>
          ) : (
            <div className="space-y-4">
              <form onSubmit={handleAddNote} className="bg-white rounded-2xl border border-gray-200 p-4">
                <textarea
                  placeholder="Add a note… (call outcome, next step, anything)"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") handleAddNote(e as unknown as React.FormEvent); }}
                  rows={3}
                  className="w-full text-sm text-gray-900 placeholder-gray-400 resize-none focus:outline-none leading-relaxed"
                />
                <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
                  <span className="text-xs text-gray-300 hidden sm:block">⌘ + Enter to save</span>
                  <button type="submit" disabled={noteLoading || !noteText.trim()}
                    className="text-xs font-semibold bg-blue-600 text-white px-4 py-1.5 rounded-lg hover:bg-blue-700 active:scale-[0.96] disabled:opacity-40 disabled:cursor-not-allowed transition-colors ml-auto">
                    {noteLoading ? "Saving…" : "Add Note"}
                  </button>
                </div>
                {noteError && <p className="text-xs text-red-500 mt-2">{noteError}</p>}
              </form>
              <ActivityLog entries={activity} notes={deal.notes} />
            </div>
          )}
          </div>
        )}
      </div>

      {showUpgradeModal && <SoftUpgradeModal onClose={() => setShowUpgradeModal(false)} />}
    </div>
  );
}
