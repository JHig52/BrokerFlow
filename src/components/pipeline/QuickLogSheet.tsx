"use client";

import { useState } from "react";
import { TextField, TextareaField, DateField } from "@/components/ui/Field";
import Sheet from "@/components/ui/Sheet";

type LogType = "call" | "message" | "site_visit" | "email" | "meeting" | "note";

const LOG_TYPES: { value: LogType; label: string }[] = [
  { value: "call",    label: "Call" },
  { value: "message", label: "Message" },
  { value: "site_visit",   label: "Site Visit" },
  { value: "email",   label: "Email" },
  { value: "meeting", label: "Meeting" },
  { value: "note",    label: "Note" },
];

interface Props {
  dealId: string;
  dealName: string;
  onClose: () => void;
  onSaved: () => void;
}

export default function QuickLogSheet({ dealId, dealName, onClose, onSaved }: Props) {
  const [type, setType] = useState<LogType>("call");
  const [note, setNote] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [nextDate, setNextDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return; // Enter-key resubmission while a request is already in flight
    if (!note.trim()) { setError("Add a note about what happened."); return; }
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/deals/${dealId}/interactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          summary: note.trim(),
          next_action: nextAction.trim() || null,
          next_action_date: nextDate || null,
        }),
      });
      if (!res.ok) throw new Error("Failed to save");
      onSaved();
    } catch {
      setError("Could not save. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet open onClose={onClose}>
      {/* Header (custom, so the deal-name subtitle can sit under the title —
          same "own the content" pattern FollowUpDrawer uses) */}
      <div
        className="flex items-center justify-between px-5 py-3 sticky top-0 z-10"
        style={{ background: "var(--ds-bg)", borderBottom: "1px solid var(--ds-border)" }}
      >
        <div>
          <h3 className="text-base font-bold" style={{ color: "var(--ds-text-heading)" }}>Log Interaction</h3>
          <p className="text-xs mt-0.5 truncate max-w-[200px]" style={{ color: "var(--ds-text-subtle)" }}>{dealName}</p>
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

      {/* Form */}
      <form onSubmit={handleSubmit} className="px-5 pt-4 pb-6 space-y-4" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 24px)" }}>
          {/* Type pills */}
          <div className="flex flex-wrap gap-2">
            {LOG_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setType(t.value)}
                className={`px-3 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  type === t.value ? "text-white" : "pointer-fine:hover:bg-[var(--ds-bg-strong)]"
                }`}
                style={type === t.value ? { background: "var(--ds-brand)" } : { background: "var(--ds-bg-medium)", color: "var(--ds-text-body)" }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Note */}
          <TextareaField
            label="What happened?"
            value={note}
            onChange={setNote}
            error={error || undefined}
            rows={3}
            placeholder="e.g. Called, interested in 2BR unit. Wants site visit next week."
          />

          {/* Next action */}
          <div className="grid grid-cols-2 gap-3">
            <TextField
              label="Next action"
              value={nextAction}
              onChange={setNextAction}
              placeholder="e.g. Call to confirm"
            />
            <DateField
              label="By when"
              value={nextDate}
              onChange={setNextDate}
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl text-white text-sm font-semibold disabled:opacity-60 cursor-pointer active:scale-[0.98] transition-all"
            style={{ background: "var(--ds-brand)" }}
          >
            {saving ? "Saving…" : "Save Interaction"}
          </button>
      </form>
    </Sheet>
  );
}
