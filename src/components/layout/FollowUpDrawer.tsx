"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import UpgradeGate from "@/components/ui/UpgradeGate";

const QuickLogSheet = dynamic(() => import("@/components/pipeline/QuickLogSheet"), { ssr: false });

interface FollowUp {
  id: string;
  buyer_name: string;
  stage: string;
  last_stage_change: string;
  developer: string | null;
  project: string | null;
  // From interactions table (Phase 9B)
  next_action?: string | null;
  next_action_date?: string | null;
  reason?: "next_action" | "stale";
}

const STAGE_LABELS: Record<string, string> = {
  new_lead:               "New Lead",
  site_visit_scheduled:   "Site Visit Scheduled",
  site_visit_done:        "Site Visit Done",
  reservation_fee_paid:   "Reservation Paid",
  cts_signed:             "CTS Signed",
  loan_financing:         "Loan / Financing",
  rfo:                    "RFO",
  turned_over:            "Turned Over",
};

function daysStale(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}

interface Props {
  open: boolean;
  followUps: FollowUp[];
  onClose: () => void;
  onSnooze: (id: string) => void;
  isFree?: boolean;
}

export default function FollowUpDrawer({ open, followUps, onClose, onSnooze, isFree = false }: Props) {
  const [snoozing, setSnoozing] = useState<string | null>(null);
  const [quickLogDeal, setQuickLogDeal] = useState<{ id: string; name: string } | null>(null);

  // Lock body scroll while open
  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    else       document.body.style.overflow = "";
    return ()  => { document.body.style.overflow = ""; };
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  async function handleSnooze(id: string) {
    setSnoozing(id);
    try {
      await fetch(`/api/followups/${id}/snooze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ days: 2 }),
      });
      onSnooze(id);
    } catch { /* silent */ }
    finally { setSnoozing(null); }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40">
      {/* Backdrop */}
      <div className="modal-backdrop absolute inset-0 bg-black/40" onClick={onClose} />

      {/* Sheet */}
      <div className="modal-sheet absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl max-h-[80vh] flex flex-col">
        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-1 shrink-0">
          <div className="w-10 h-1 bg-gray-300 rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 shrink-0">
          <div>
            <h2 className="text-base font-bold text-gray-900">Follow-up Needed</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {followUps.length === 0
                ? "All caught up!"
                : (() => {
                    const na = followUps.filter((f) => f.reason === "next_action").length;
                    const stale = followUps.length - na;
                    const parts = [];
                    if (na > 0) parts.push(`${na} action${na !== 1 ? "s" : ""} due`);
                    if (stale > 0) parts.push(`${stale} stale`);
                    return parts.join(" · ");
                  })()}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* List */}
        <div
          className="overflow-y-auto flex-1 px-4 pt-3 space-y-2"
          style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 24px)" }}
        >
          {isFree ? (
            <UpgradeGate
              feature="Follow-up Reminders"
              description="Get daily alerts for deals that haven't moved in 3+ days so you never miss a follow-up. Available on Solo plan."
            />
          ) : followUps.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-4xl mb-3">🎉</p>
              <p className="text-sm text-gray-500 font-medium">You&apos;re all caught up!</p>
              <p className="text-xs text-gray-400 mt-1">No deals need follow-up right now.</p>
            </div>
          ) : (
            followUps.map((f) => {
              const isNextAction = f.reason === "next_action";
              const days = daysStale(f.last_stage_change);
              const urgent = isNextAction || days >= 7;

              // Format next_action_date as relative string
              const nextDate = f.next_action_date ? new Date(f.next_action_date) : null;
              const today = new Date(); today.setHours(0, 0, 0, 0);
              const daysOverdue = nextDate ? Math.floor((today.getTime() - nextDate.getTime()) / 86400000) : 0;
              const nextDateLabel = nextDate
                ? daysOverdue === 0 ? "today"
                : daysOverdue === 1 ? "yesterday"
                : `${daysOverdue} days ago`
                : null;

              return (
                <div
                  key={f.id}
                  className={`bg-white rounded-2xl border p-4 flex items-start gap-3 ${
                    urgent ? "border-red-200 bg-red-50" : "border-amber-200 bg-amber-50"
                  }`}
                >
                  {/* Urgency indicator */}
                  <div className={`mt-0.5 w-2 h-2 rounded-full shrink-0 ${urgent ? "bg-red-400" : "bg-amber-400"}`} />

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/dashboard/deals/${f.id}`}
                      onClick={onClose}
                      className="text-sm font-semibold transition-colors leading-tight block truncate" style={{ color: "var(--ds-text-heading)" }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = "var(--ds-brand)")}
                      onMouseLeave={(e) => (e.currentTarget.style.color = "var(--ds-text-heading)")}
                    >
                      {f.buyer_name}
                    </Link>
                    <p className="text-xs text-gray-500 mt-0.5 truncate">
                      {[STAGE_LABELS[f.stage] ?? f.stage, f.project, f.developer]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {isNextAction && f.next_action ? (
                      <p className="text-xs font-semibold mt-1 text-red-600 truncate">
                        {f.next_action} · due {nextDateLabel}
                      </p>
                    ) : (
                      <p className={`text-xs font-semibold mt-1 ${urgent ? "text-red-600" : "text-amber-600"}`}>
                        {days === 1 ? "1 day" : `${days} days`} without update
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={(e) => { e.stopPropagation(); setQuickLogDeal({ id: f.id, name: f.buyer_name }); }}
                      className="text-xs font-medium px-3 min-h-[44px] rounded-lg border cursor-pointer transition-colors"
                      style={{ color: "var(--ds-brand)", borderColor: "var(--ds-brand-medium)" }}
                    >
                      Log
                    </button>
                    <button
                      onClick={() => handleSnooze(f.id)}
                      disabled={snoozing === f.id}
                      className="text-xs font-medium text-gray-500 hover:text-gray-700 bg-white border border-gray-200 px-3 min-h-[44px] rounded-lg disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      {snoozing === f.id ? "…" : "Snooze 2d"}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {quickLogDeal && (
        <QuickLogSheet
          dealId={quickLogDeal.id}
          dealName={quickLogDeal.name}
          onClose={() => setQuickLogDeal(null)}
          onSaved={() => {
            setQuickLogDeal(null);
            // Optionally snooze the follow-up after logging
            onSnooze(quickLogDeal.id);
          }}
        />
      )}
    </div>
  );
}
