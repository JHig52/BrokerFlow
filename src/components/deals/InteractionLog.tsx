"use client";

import { useState, useEffect, useRef } from "react";
import type { Interaction, InteractionType } from "@/types/crm";
import { INTERACTION_TYPE_CONFIG as TYPE_CONFIG, INTERACTION_TYPE_ORDER as TYPE_ORDER, relativeTime, formatDate } from "@/lib/interactionDisplay";
import { useToast } from "@/components/ui/ToastProvider";
import Card from "@/components/ui/Card";
import Skeleton from "@/components/ui/Skeleton";
import { TextField, TextareaField, DateField } from "@/components/ui/Field";

interface Props {
  dealId: string;
}

export default function InteractionLog({ dealId }: Props) {
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [loading, setLoading]           = useState(true);

  // Form state
  const [type, setType]                 = useState<InteractionType>("call");
  const [summary, setSummary]           = useState("");
  const [nextAction, setNextAction]     = useState("");
  const [nextDate, setNextDate]         = useState("");
  const [submitting, setSubmitting]     = useState(false);
  const [formError, setFormError]       = useState("");
  const [showForm, setShowForm]         = useState(false);
  const hasFetched = useRef<boolean>(false);
  const { toast } = useToast();

  useEffect(() => {
    if (hasFetched.current) return;
    fetch(`/api/deals/${dealId}/interactions`)
      .then((r) => r.json())
      .then((data) => { setInteractions(Array.isArray(data) ? data : []); setLoading(false); hasFetched.current = true; })
      .catch(() => setLoading(false));
  }, [dealId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return; // Enter-key resubmission while a request is already in flight
    if (!summary.trim()) { setFormError("Enter a summary"); return; }
    setSubmitting(true);
    setFormError("");

    try {
      const res = await fetch(`/api/deals/${dealId}/interactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          summary: summary.trim(),
          next_action:      nextAction.trim() || null,
          next_action_date: nextDate || null,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      const created = await res.json();
      setInteractions((prev) => [created, ...prev]);
      setSummary(""); setNextAction(""); setNextDate(""); setShowForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSubmitting(false);
    }
  }

  function closeForm() {
    setShowForm(false);
    setSummary(""); setNextAction(""); setNextDate(""); setFormError("");
  }

  async function remove(id: string) {
    const index = interactions.findIndex((i) => i.id === id);
    const removed = interactions[index];
    setInteractions((prev) => prev.filter((i) => i.id !== id));
    try {
      const res = await fetch(`/api/deals/${dealId}/interactions?interaction_id=${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
    } catch {
      if (removed) {
        setInteractions((prev) => {
          const next = [...prev];
          next.splice(Math.min(index, next.length), 0, removed);
          return next;
        });
      }
      toast({
        message: "Couldn't delete that entry. Try again.",
        variant: "error",
        action: { label: "Retry", onClick: () => remove(id) },
      });
    }
  }

  const nextDueInteraction = [...interactions]
    .filter((i) => i.next_action_date)
    .sort((a, b) => a.next_action_date!.localeCompare(b.next_action_date!))[0];

  return (
    <div className="space-y-3">
      {/* Next action banner */}
      {nextDueInteraction?.next_action && (
        <div
          className="rounded-2xl px-4 py-3 flex items-start gap-3"
          style={{ background: "var(--ds-brand-softer)", border: "1px solid var(--ds-border)" }}
        >
          <svg className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "var(--ds-brand)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <div className="min-w-0">
            <p className="text-xs font-semibold" style={{ color: "var(--ds-brand)" }}>Next Action</p>
            <p className="text-sm mt-0.5" style={{ color: "var(--ds-brand)" }}>{nextDueInteraction.next_action}</p>
            <p className="text-xs mt-0.5" style={{ color: "var(--ds-brand)" }}>{formatDate(nextDueInteraction.next_action_date!)}</p>
          </div>
        </div>
      )}

      {/* Log card */}
      <Card padding="md" radius="lg">
        <div className="flex items-center justify-between mb-4">
          <p style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--tracking-widest)", color: "var(--ds-text-subtle)" }} className="uppercase">
            Activity
          </p>
          <button
            onClick={() => (showForm ? closeForm() : setShowForm(true))}
            className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full active:scale-95 transition-all pointer-fine:hover:bg-[var(--ds-brand-soft)]"
            style={{ color: "var(--ds-brand)", background: "var(--ds-brand-softer)", minHeight: "var(--touch-target-min)" }}
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Log
          </button>
        </div>

        {/* Log form */}
        {showForm && (
          <form onSubmit={submit} className="tab-panel mb-5 rounded-xl p-4 space-y-3" style={{ background: "var(--ds-bg-soft)" }}>
            {/* Type selector */}
            <div className="flex flex-wrap gap-1.5">
              {TYPE_ORDER.map((t) => {
                const cfg = TYPE_CONFIG[t];
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setType(t)}
                    className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full transition-all active:scale-95 ${
                      type === t ? cfg.color + " ring-1 ring-current" : ""
                    }`}
                    style={type === t ? undefined : { background: "var(--ds-bg)", color: "var(--ds-text-subtle)", border: "1px solid var(--ds-border)" }}
                  >
                    {cfg.icon}
                    {cfg.label}
                  </button>
                );
              })}
            </div>

            <TextareaField
              label="Summary"
              value={summary}
              onChange={setSummary}
              placeholder="What happened? What did you discuss?"
              rows={2}
            />

            <div className="grid grid-cols-2 gap-2">
              <div className="col-span-2 sm:col-span-1">
                <TextField
                  label="Next action"
                  value={nextAction}
                  onChange={setNextAction}
                  placeholder="Optional"
                />
              </div>
              <DateField label="Next action date" value={nextDate} onChange={setNextDate} />
            </div>

            {formError && <p className="text-xs font-medium" style={{ color: "var(--ds-field-error)" }}>{formError}</p>}

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 text-white text-sm font-semibold py-2 rounded-xl active:scale-[0.98] transition-all disabled:opacity-50 pointer-fine:hover:bg-[var(--ds-brand-strong)]"
                style={{ background: "var(--ds-brand)" }}
              >
                {submitting ? "Saving…" : "Save"}
              </button>
              <button
                type="button"
                onClick={closeForm}
                className="px-4 text-sm rounded-xl active:scale-[0.98] transition-all pointer-fine:hover:bg-[var(--ds-bg-soft)]"
                style={{ color: "var(--ds-text-body)", background: "var(--ds-bg)", border: "1px solid var(--ds-border)" }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Timeline */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex gap-3">
                <Skeleton height={32} radius="full" className="w-8 shrink-0" />
                <div className="flex-1 space-y-1.5 pt-1">
                  <Skeleton height={12} className="w-3/4" />
                  <Skeleton height={12} className="w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : interactions.length === 0 ? (
          <p className="text-sm text-center py-6" style={{ color: "var(--ds-text-subtle)" }}>No activity yet. Log your first interaction.</p>
        ) : (
          <div className="relative">
            <div className="absolute left-4 top-4 bottom-4 w-px" style={{ background: "var(--ds-border)" }} />
            <ul className="space-y-4">
              {interactions.map((item) => {
                const cfg = TYPE_CONFIG[item.type] ?? TYPE_CONFIG.note;
                return (
                  <li key={item.id} className="flex gap-3 relative group/item">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 z-10 ${cfg.color}`}>
                      {cfg.icon}
                    </div>
                    <div className="flex-1 min-w-0 pt-0.5">
                      <div className="flex items-start justify-between gap-1">
                        <div className="min-w-0">
                          <span className="uppercase" style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--tracking-widest)", color: "var(--ds-text-subtle)" }}>{cfg.label}</span>
                          {item.summary && <p className="text-sm leading-snug mt-0.5" style={{ color: "var(--ds-text-body)" }}>{item.summary}</p>}
                        </div>
                        <button
                          onClick={() => remove(item.id)}
                          aria-label="Delete entry"
                          className="pointer-fine:opacity-0 pointer-fine:group-hover/item:opacity-100 shrink-0 transition-all active:scale-90 mt-0.5"
                          style={{ color: "var(--ds-text-subtle)" }}
                          title="Delete"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                      {item.next_action && (
                        <div
                          className="mt-1.5 flex items-center gap-1.5 text-xs rounded-lg px-2 py-1 w-fit"
                          style={{ color: "var(--ds-brand)", background: "var(--ds-brand-softer)" }}
                        >
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                          </svg>
                          {item.next_action}
                          {item.next_action_date && (
                            <span style={{ color: "var(--ds-brand-medium)" }}>· {formatDate(item.next_action_date)}</span>
                          )}
                        </div>
                      )}
                      <p className="text-xs mt-1" style={{ color: "var(--ds-text-subtle)" }}>{relativeTime(item.created_at)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </Card>
    </div>
  );
}
