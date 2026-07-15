"use client";

import { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import UpgradeGate from "@/components/ui/UpgradeGate";
import Sheet from "@/components/ui/Sheet";
import Card from "@/components/ui/Card";
import { useToast } from "@/components/ui/ToastProvider";

// Matches --duration-modal (200ms) — the collapse animation must finish
// before the row is actually removed from the list, or the exit never plays.
const EXIT_MS = 200;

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

// The "Command Center" surface — mounted ONCE at the NavShell (Slice 3) and
// reparented onto the shared Sheet primitive (scrim, focus trap, Esc,
// scroll lock). Content, actions (Log / Snooze 2d), and the free-tier
// UpgradeGate substitution are unchanged.
export default function FollowUpDrawer({ open, followUps, onClose, onSnooze, isFree = false }: Props) {
  const [snoozing, setSnoozing] = useState<string | null>(null);
  const [quickLogDeal, setQuickLogDeal] = useState<{ id: string; name: string } | null>(null);
  const [exitingIds, setExitingIds] = useState<Set<string>>(new Set());
  const { toast } = useToast();

  // A priority only leaves the list once its action is confirmed (matches
  // the archive/document-status F-06 convention elsewhere in the app — never
  // remove speculatively, since there's nothing to roll back that way).
  // The collapse animation plays first; the row is dropped from the parent's
  // list only once it's finished, so remaining priorities reflow smoothly.
  function dismiss(id: string) {
    setExitingIds((prev) => new Set(prev).add(id));
    window.setTimeout(() => {
      onSnooze(id);
      setExitingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, EXIT_MS);
  }

  async function handleSnooze(id: string) {
    const target = followUps.find((f) => f.id === id);
    setSnoozing(id);
    try {
      const res = await fetch(`/api/followups/${id}/snooze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ days: 2 }),
      });
      if (!res.ok) throw new Error("snooze failed");
      dismiss(id);
    } catch {
      toast({
        message: `Couldn't snooze ${target?.buyer_name ?? "that deal"} — try again.`,
        variant: "error",
        action: { label: "Retry", onClick: () => handleSnooze(id) },
      });
    } finally {
      setSnoozing(null);
    }
  }

  const subtitle =
    followUps.length === 0
      ? "All caught up!"
      : (() => {
          const na = followUps.filter((f) => f.reason === "next_action").length;
          const stale = followUps.length - na;
          const parts = [];
          if (na > 0) parts.push(`${na} action${na !== 1 ? "s" : ""} due`);
          if (stale > 0) parts.push(`${stale} stale`);
          return parts.join(" · ");
        })();

  return (
    <>
      <Sheet open={open} onClose={onClose}>
        {/* Header (copy preserved verbatim) */}
        <div
          className="flex items-center justify-between pl-5 pr-2 py-2 shrink-0 sticky top-0 z-10"
          style={{ background: "var(--ds-bg)", borderBottom: "1px solid var(--ds-border)" }}
        >
          <div>
            <h2 className="text-base font-bold" style={{ color: "var(--ds-text-heading)" }}>
              Follow-up Needed
            </h2>
            <p className="text-xs mt-0.5" style={{ color: "var(--ds-text-subtle)" }}>
              {subtitle}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer transition-colors"
            style={{ color: "var(--ds-text-subtle)" }}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* List */}
        <div
          className="px-4 pt-3"
          style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 24px)" }}
        >
          {isFree ? (
            <UpgradeGate
              feature="Follow-up Reminders"
              description="Get daily alerts for deals that haven't moved in 3+ days so you never miss a follow-up. Available on Solo plan."
            />
          ) : followUps.length === 0 ? (
            <div className="deal-card-enter text-center py-12">
              <p className="text-sm font-medium" style={{ color: "var(--ds-text-body)" }}>
                You&apos;re all caught up!
              </p>
              <p className="text-xs mt-1" style={{ color: "var(--ds-text-subtle)" }}>
                No deals need follow-up right now.
              </p>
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

              const leaving = exitingIds.has(f.id);

              return (
                <div key={f.id} className={`collapsible-row${leaving ? " is-leaving" : ""}`}>
                <Card
                  padding="sm"
                  radius="lg"
                  className="collapsible-row-inner flex items-start gap-3"
                  style={{
                    background: urgent ? "var(--ds-danger-bg)" : "var(--ds-warning-bg)",
                    borderColor: urgent ? "var(--ds-danger-border)" : "var(--ds-warning-border)",
                  }}
                >
                  {/* Urgency indicator */}
                  <div
                    className="mt-0.5 w-2 h-2 rounded-full shrink-0"
                    style={{ background: urgent ? "var(--ds-danger)" : "var(--ds-warning)" }}
                  />

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/dashboard/deals/${f.id}`}
                      onClick={onClose}
                      className="text-sm font-semibold transition-colors leading-tight block truncate"
                      style={{ color: "var(--ds-text-heading)" }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = "var(--ds-brand)")}
                      onMouseLeave={(e) => (e.currentTarget.style.color = "var(--ds-text-heading)")}
                    >
                      {f.buyer_name}
                    </Link>
                    <p className="text-xs mt-0.5 truncate" style={{ color: "var(--ds-text-subtle)" }}>
                      {[STAGE_LABELS[f.stage] ?? f.stage, f.project, f.developer]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {isNextAction && f.next_action ? (
                      <p className="text-xs font-semibold mt-1 truncate" style={{ color: "var(--ds-danger-text)" }}>
                        {f.next_action} · due {nextDateLabel}
                      </p>
                    ) : (
                      <p
                        className="text-xs font-semibold mt-1"
                        style={{ color: urgent ? "var(--ds-danger-text)" : "var(--ds-warning-text)" }}
                      >
                        {days === 1 ? "1 day" : `${days} days`} without update
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={(e) => { e.stopPropagation(); setQuickLogDeal({ id: f.id, name: f.buyer_name }); }}
                      disabled={leaving}
                      className="text-xs font-medium px-3 min-h-[44px] rounded-lg border cursor-pointer transition-colors disabled:opacity-50"
                      style={{ color: "var(--ds-brand)", borderColor: "var(--ds-brand-medium)", background: "var(--ds-bg)" }}
                    >
                      Log
                    </button>
                    <button
                      onClick={() => handleSnooze(f.id)}
                      disabled={snoozing === f.id || leaving}
                      className="text-xs font-medium px-3 min-h-[44px] rounded-lg disabled:opacity-50 transition-colors cursor-pointer"
                      style={{
                        color: "var(--ds-text-body)",
                        background: "var(--ds-bg)",
                        border: "1px solid var(--ds-border-medium)",
                      }}
                    >
                      {snoozing === f.id ? "…" : "Snooze 2d"}
                    </button>
                  </div>
                </Card>
                </div>
              );
            })
          )}
        </div>
      </Sheet>

      {quickLogDeal && (
        <QuickLogSheet
          dealId={quickLogDeal.id}
          dealName={quickLogDeal.name}
          onClose={() => setQuickLogDeal(null)}
          onSaved={() => {
            setQuickLogDeal(null);
            // A saved log counts as handling the priority — same collapse
            // treatment as a confirmed snooze.
            dismiss(quickLogDeal.id);
          }}
        />
      )}
    </>
  );
}
