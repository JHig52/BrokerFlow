"use client";

import { useState } from "react";
import { TextField, TextareaField, DateField } from "@/components/ui/Field";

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
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/50 cursor-pointer" onClick={onClose} />
      <div className="modal-sheet absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl overflow-y-auto max-h-[85vh] flex flex-col">
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 bg-gray-300 rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
          <div>
            <h3 className="text-base font-bold" style={{ color: "var(--ds-text-heading)" }}>Log Interaction</h3>
            <p className="text-xs text-gray-400 mt-0.5 truncate max-w-[200px]">{dealName}</p>
          </div>
          <button onClick={onClose} className="p-2.5 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer">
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
                  type === t.value
                    ? "text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
                style={type === t.value ? { background: "var(--ds-brand)" } : {}}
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
      </div>
    </div>
  );
}
