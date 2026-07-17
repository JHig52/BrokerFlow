"use client";

import { useState, useEffect } from "react";
import { TextField } from "@/components/ui/Field";

interface Props {
  initialName:  string;
  initialPhone: string;
  email:        string;
}

export default function ProfileForm({ initialName, initialPhone, email }: Props) {
  const [name,    setName]    = useState(initialName);
  const [phone,   setPhone]   = useState(initialPhone);
  const [saving,  setSaving]  = useState(false);
  const [saved,   setSaved]   = useState(false);
  const [error,   setError]   = useState("");

  const dirty = name.trim() !== initialName || phone.trim() !== initialPhone;

  // Auto-dismiss saved state
  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 2000);
    return () => clearTimeout(t);
  }, [saved]);

  async function handleSave() {
    if (!dirty || saving) return;
    setError("");
    setSaving(true);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: name.trim(), phone: phone.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to save");
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">

      {/* Email — read-only */}
      <div>
        <p className="mb-1" style={{ font: "var(--text-label)", color: "var(--ds-text-heading)" }}>Email</p>
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium truncate" style={{ color: "var(--ds-text-body)" }}>{email || "—"}</p>
          <span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded" style={{ color: "var(--ds-text-subtle)", background: "var(--ds-bg-soft)" }}>
            read-only
          </span>
        </div>
      </div>

      {/* Full name */}
      <TextField
        label="Full name"
        value={name}
        onChange={setName}
        autoComplete="name"
        placeholder="e.g. Jordan Smith"
      />

      {/* Phone */}
      <div>
        <TextField
          label="Phone number"
          type="tel"
          value={phone}
          onChange={setPhone}
          autoComplete="tel"
          placeholder="e.g. +1 555 000 0000"
        />
        <p className="mt-1.5 text-xs" style={{ color: "var(--ds-text-subtle)" }}>Used for account recovery and future notifications</p>
      </div>

      {error && (
        <p className="text-sm rounded-xl px-3 py-2" style={{ color: "var(--ds-danger)", background: "var(--ds-danger-bg)" }}>{error}</p>
      )}

      {/* Save bar — slides in when dirty */}
      <div
        className={`transition-all duration-200 overflow-hidden ${dirty || saved ? "max-h-16 opacity-100" : "max-h-0 opacity-0"}`}
      >
        <button
          onClick={handleSave}
          disabled={saving || !dirty}
          className="w-full py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-[0.98] text-white disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]"
          style={{ background: saved ? "var(--ds-success)" : "var(--ds-brand)" }}
        >
          {saving ? "Saving…" : saved ? "Saved ✓" : "Save changes"}
        </button>
      </div>
    </div>
  );
}
