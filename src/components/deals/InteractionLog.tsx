"use client";

import { useState, useEffect, useRef } from "react";
import type { Interaction, InteractionType } from "@/types/crm";

interface Props {
  dealId: string;
}

const TYPE_CONFIG: Record<InteractionType, { icon: React.ReactNode; label: string; color: string }> = {
  call:       { icon: <PhoneIcon />,    label: "Call",       color: "bg-[var(--ds-info-bg)] text-[var(--ds-info)]"       },
  message:    { icon: <MessageIcon />,  label: "Message",    color: "bg-[var(--ds-brand-soft)] text-[var(--ds-brand)]"    },
  site_visit: { icon: <HomeIcon />,     label: "Site Visit", color: "bg-[var(--ds-success-bg)] text-[var(--ds-success)]" },
  email:      { icon: <EmailIcon />,    label: "Email",      color: "bg-[var(--ds-bg-medium)] text-[var(--ds-text-subtle)]" },
  meeting:    { icon: <MeetingIcon />,  label: "Meeting",    color: "bg-[var(--ds-warning-bg)] text-[var(--ds-warning)]"  },
  note:       { icon: <NoteIcon />,     label: "Note",       color: "bg-[var(--ds-bg-medium)] text-[var(--ds-text-body)]" },
};

const TYPE_ORDER: InteractionType[] = ["call", "message", "site_visit", "email", "meeting", "note"];

function relativeTime(iso: string) {
  const diff  = Date.now() - new Date(iso).getTime();
  const mins  = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days  = Math.floor(diff / 86400000);
  if (mins < 1)   return "Just now";
  if (mins < 60)  return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7)   return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric" });
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-PH", { weekday: "short", month: "short", day: "numeric" });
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

  useEffect(() => {
    if (hasFetched.current) return;
    fetch(`/api/deals/${dealId}/interactions`)
      .then((r) => r.json())
      .then((data) => { setInteractions(Array.isArray(data) ? data : []); setLoading(false); hasFetched.current = true; })
      .catch(() => setLoading(false));
  }, [dealId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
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

  async function remove(id: string) {
    setInteractions((prev) => prev.filter((i) => i.id !== id));
    await fetch(`/api/deals/${dealId}/interactions?interaction_id=${id}`, { method: "DELETE" });
  }

  const nextDueInteraction = [...interactions]
    .filter((i) => i.next_action_date)
    .sort((a, b) => a.next_action_date!.localeCompare(b.next_action_date!))[0];

  return (
    <div className="space-y-3">
      {/* Next action banner */}
      {nextDueInteraction?.next_action && (
        <div className="bg-[var(--ds-brand-softer)] border border-[var(--ds-border)] rounded-2xl px-4 py-3 flex items-start gap-3">
          <svg className="w-4 h-4 text-[var(--ds-brand)] mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--ds-brand)]">Next Action</p>
            <p className="text-sm text-[var(--ds-brand)] mt-0.5">{nextDueInteraction.next_action}</p>
            <p className="text-xs text-[var(--ds-brand)] mt-0.5">{formatDate(nextDueInteraction.next_action_date!)}</p>
          </div>
        </div>
      )}

      {/* Log card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Activity</h2>
          <button
            onClick={() => setShowForm((v) => !v)}
            className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ds-brand)] bg-[var(--ds-brand-softer)] px-2.5 py-1 rounded-full hover:bg-[var(--ds-brand-soft)] active:scale-95 transition-all"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Log
          </button>
        </div>

        {/* Log form */}
        {showForm && (
          <form onSubmit={submit} className="mb-5 bg-gray-50 rounded-xl p-4 space-y-3">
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
                      type === t ? cfg.color + " ring-1 ring-current" : "bg-white text-gray-500 border border-gray-200"
                    }`}
                  >
                    {cfg.icon}
                    {cfg.label}
                  </button>
                );
              })}
            </div>

            {/* Summary */}
            <textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="What happened? What did you discuss?"
              rows={2}
              className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-[var(--ds-brand)] bg-white"
            />

            {/* Next action */}
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={nextAction}
                onChange={(e) => setNextAction(e.target.value)}
                placeholder="Next action (optional)"
                className="col-span-2 sm:col-span-1 text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[var(--ds-brand)] bg-white"
              />
              <input
                type="date"
                value={nextDate}
                onChange={(e) => setNextDate(e.target.value)}
                className="text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[var(--ds-brand)] bg-white"
              />
            </div>

            {formError && <p className="text-xs text-red-500">{formError}</p>}

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 bg-[var(--ds-brand)] text-white text-sm font-semibold py-2 rounded-xl hover:bg-[var(--ds-brand-strong)] active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {submitting ? "Saving…" : "Save"}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 text-sm text-gray-500 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 active:scale-[0.98] transition-all"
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
                <div className="w-8 h-8 bg-gray-100 rounded-full animate-pulse shrink-0" />
                <div className="flex-1 space-y-1.5 pt-1">
                  <div className="h-3 bg-gray-100 rounded animate-pulse w-3/4" />
                  <div className="h-3 bg-gray-100 rounded animate-pulse w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : interactions.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">No activity yet. Log your first interaction.</p>
        ) : (
          <div className="relative">
            <div className="absolute left-4 top-4 bottom-4 w-px bg-gray-100" />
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
                          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{cfg.label}</span>
                          {item.summary && <p className="text-sm text-gray-700 leading-snug mt-0.5">{item.summary}</p>}
                        </div>
                        <button
                          onClick={() => remove(item.id)}
                          className="opacity-0 group-hover/item:opacity-100 shrink-0 text-gray-300 hover:text-red-400 transition-all active:scale-90 mt-0.5"
                          title="Delete"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                      {item.next_action && (
                        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[var(--ds-brand)] bg-[var(--ds-brand-softer)] rounded-lg px-2 py-1 w-fit">
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                          </svg>
                          {item.next_action}
                          {item.next_action_date && (
                            <span className="text-[var(--ds-brand-medium)]">· {formatDate(item.next_action_date)}</span>
                          )}
                        </div>
                      )}
                      <p className="text-xs text-gray-400 mt-1">{relativeTime(item.created_at)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

// Icon components
function PhoneIcon()   { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" /></svg>; }
function MessageIcon() { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" /></svg>; }
function HomeIcon()    { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" /></svg>; }
function EmailIcon()   { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" /></svg>; }
function MeetingIcon() { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" /></svg>; }
function NoteIcon()    { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125" /></svg>; }
