"use client";

import { useEffect, useRef, useState } from "react";
import Card from "@/components/ui/Card";
import Skeleton from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/ToastProvider";
import type { InteractionType } from "@/types/crm";
import { INTERACTION_TYPE_CONFIG, relativeTime, formatDate } from "@/lib/interactionDisplay";

interface TimelineItem {
  id: string;
  deal_id: string;
  type: InteractionType;
  summary: string | null;
  next_action: string | null;
  next_action_date: string | null;
  created_at: string;
  deal_label: string | null;
}

/**
 * Aggregate activity timeline across every deal linked to this contact —
 * a contact can have several deals, each with its own per-deal interaction
 * log (the Deal-detail Activity tab), so this view merges them and shows
 * which deal each entry came from. Read + delete only; logging a new
 * interaction still happens from a specific deal (Activity tab or the
 * follow-ups Quick Log sheet), since a contact-level form can't know which
 * deal a new entry belongs to.
 */
export default function ContactActivityTimeline({ contactId }: { contactId: string }) {
  const [items, setItems]     = useState<TimelineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const fetchedFor = useRef<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (fetchedFor.current === contactId) return;
    setLoading(true);
    fetch(`/api/contacts/${contactId}/interactions`)
      .then((r) => r.json())
      .then((data) => { setItems(Array.isArray(data) ? data : []); setLoading(false); fetchedFor.current = contactId; })
      .catch(() => setLoading(false));
  }, [contactId]);

  async function remove(item: TimelineItem) {
    const index = items.findIndex((i) => i.id === item.id);
    setItems((prev) => prev.filter((i) => i.id !== item.id));
    try {
      const res = await fetch(`/api/deals/${item.deal_id}/interactions?interaction_id=${item.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
    } catch {
      setItems((prev) => {
        const next = [...prev];
        next.splice(Math.min(index, next.length), 0, item);
        return next;
      });
      toast({
        message: "Couldn't delete that entry. Try again.",
        variant: "error",
        action: { label: "Retry", onClick: () => remove(item) },
      });
    }
  }

  return (
    <Card padding="md" radius="lg">
      <p className="uppercase mb-3" style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--tracking-widest)", color: "var(--ds-text-subtle)" }}>
        Activity
      </p>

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
      ) : items.length === 0 ? (
        <p className="text-sm text-center py-6" style={{ color: "var(--ds-text-subtle)" }}>
          No activity yet. Log your first interaction from a deal.
        </p>
      ) : (
        <div className="relative">
          <div className="absolute left-4 top-4 bottom-4 w-px" style={{ background: "var(--ds-border)" }} />
          <ul className="space-y-4">
            {items.map((item) => {
              const cfg = INTERACTION_TYPE_CONFIG[item.type] ?? INTERACTION_TYPE_CONFIG.note;
              return (
                <li key={item.id} className="flex gap-3 relative group/item">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 z-10 ${cfg.color}`}>
                    {cfg.icon}
                  </div>
                  <div className="flex-1 min-w-0 pt-0.5">
                    <div className="flex items-start justify-between gap-1">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="uppercase" style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--tracking-widest)", color: "var(--ds-text-subtle)" }}>
                            {cfg.label}
                          </span>
                          {item.deal_label && (
                            <span className="text-xs truncate" style={{ color: "var(--ds-text-subtle)" }}>
                              · {item.deal_label}
                            </span>
                          )}
                        </div>
                        {item.summary && <p className="text-sm leading-snug mt-0.5" style={{ color: "var(--ds-text-body)" }}>{item.summary}</p>}
                      </div>
                      <button
                        onClick={() => remove(item)}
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
  );
}
