"use client";

import { useState, useEffect } from "react";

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
        <p className="text-[10px] font-bold tracking-[0.12em] uppercase text-gray-400 mb-1">Email</p>
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-gray-700 truncate">{email || "—"}</p>
          <span className="shrink-0 text-[10px] font-semibold text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
            read-only
          </span>
        </div>
      </div>

      {/* Full name */}
      <div>
        <label htmlFor="profile-name" className="block text-[10px] font-bold tracking-[0.12em] uppercase text-gray-400 mb-1">
          Full name
        </label>
        <input
          id="profile-name"
          type="text"
          autoComplete="name"
          placeholder="e.g. Maria Santos"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:bg-white transition-colors"
        />
      </div>

      {/* Phone */}
      <div>
        <label htmlFor="profile-phone" className="block text-[10px] font-bold tracking-[0.12em] uppercase text-gray-400 mb-1">
          Mobile number
        </label>
        <div className="flex">
          <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-gray-200 bg-gray-100 text-gray-500 text-sm select-none shrink-0">
            🇵🇭 +63
          </span>
          <input
            id="profile-phone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            placeholder="9XX XXX XXXX"
            value={phone.replace(/^\+63/, "")}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "").replace(/^0/, "").slice(0, 10);
              setPhone(digits ? `+63${digits}` : "");
            }}
            className="flex-1 min-w-0 rounded-r-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:bg-white transition-colors"
          />
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 rounded-xl px-3 py-2">{error}</p>
      )}

      {/* Save bar — slides in when dirty */}
      <div
        className={`transition-all duration-200 overflow-hidden ${dirty || saved ? "max-h-16 opacity-100" : "max-h-0 opacity-0"}`}
      >
        <button
          onClick={handleSave}
          disabled={saving || !dirty}
          className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-[0.98] ${
            saved
              ? "bg-green-500 text-white"
              : "bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
          }`}
        >
          {saving ? "Saving…" : saved ? "Saved ✓" : "Save changes"}
        </button>
      </div>
    </div>
  );
}
