"use client";

import { useState } from "react";
import Image from "next/image";

interface Props {
  onClose: () => void;
  onUnlocked: () => void;
}

export default function GCashModal({ onClose, onUnlocked }: Props) {
  const [ref, setRef]       = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState("");

  const digits = ref.replace(/\D/g, "");
  const isValid = digits.length === 13;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid || loading) return;
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/gcash-unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ referenceNumber: digits }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Something went wrong");
      onUnlocked();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div
        className="relative w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl overflow-hidden"
        style={{ background: "var(--ds-bg)", paddingBottom: "max(24px, env(safe-area-inset-bottom))" }}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1 sm:hidden">
          <div className="w-9 h-1 rounded-full" style={{ background: "var(--ds-border-medium)" }} />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-4 pb-3" style={{ borderBottom: "1px solid var(--ds-border)" }}>
          <h2 className="text-base font-bold tracking-tight" style={{ color: "var(--ds-text-heading)" }}>GCash Transfer</h2>
          <button
            onClick={onClose}
            className="pointer-fine:hover:opacity-70 transition-opacity p-1 -mr-1 min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Close"
            style={{ color: "var(--ds-text-subtle)" }}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 pt-5 pb-2 space-y-5">
          {/* QR Placeholder */}
          <div className="flex justify-center">
            <div className="w-48 h-48 rounded-xl flex items-center justify-center overflow-hidden" style={{ background: "var(--ds-bg-soft)", border: "1px solid var(--ds-border)" }}>
              <Image
                src="/gcash-qr-placeholder.png"
                alt="GCash QR Code"
                width={192}
                height={192}
                className="object-contain"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
              {/* Fallback if image missing */}
              <div className="absolute flex flex-col items-center gap-1 pointer-events-none" style={{ color: "var(--ds-border-medium)" }}>
                <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 013.75 9.375v-4.5zM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 01-1.125-1.125v-4.5zM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0113.5 9.375v-4.5z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 6.75h.75v.75h-.75v-.75zM6.75 16.5h.75v.75h-.75V16.5zM16.5 6.75h.75v.75h-.75v-.75zM13.5 13.5h.75v.75h-.75v-.75zM13.5 18.75h.75v.75h-.75v-.75zM18.75 13.5h.75v.75h-.75v-.75zM18.75 18.75h.75v.75h-.75v-.75zM16.5 16.5h.75v.75h-.75v-.75z" />
                </svg>
                <span className="text-xs">QR Code</span>
              </div>
            </div>
          </div>

          <div className="text-center text-xs -mt-1" style={{ color: "var(--ds-text-subtle)" }}>
            Scan with GCash app to send payment
          </div>

          {/* Reference number input */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold tracking-wide uppercase" style={{ color: "var(--ds-text-body)" }}>
              GCash Reference Number
            </label>
            <input
              type="text"
              inputMode="numeric"
              placeholder="13-digit reference number"
              value={ref}
              onChange={(e) => {
                const cleaned = e.target.value.replace(/\D/g, "").slice(0, 13);
                setRef(cleaned);
              }}
              className="w-full px-4 py-3 text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--ds-brand)] focus:border-transparent font-mono tracking-widest placeholder:tracking-normal placeholder:font-sans min-h-[44px]"
              style={{ border: "1px solid var(--ds-border)", color: "var(--ds-text-heading)", background: "var(--ds-field-bg)" }}
              autoComplete="off"
            />
            <p className="text-xs" style={{ color: "var(--ds-text-subtle)" }}>
              {digits.length}/13 digits entered
            </p>
          </div>

          {error && (
            <p className="text-xs rounded-xl px-3 py-2" style={{ color: "var(--ds-danger)", background: "var(--ds-danger-bg)" }}>{error}</p>
          )}

          <button
            type="submit"
            disabled={!isValid || loading}
            className="w-full py-3.5 min-h-[44px] pointer-fine:hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-bold rounded-xl transition-colors"
            style={{ background: "var(--ds-brand)" }}
          >
            {loading ? "Submitting…" : "Submit Reference Number"}
          </button>

          <p className="text-xs text-center leading-relaxed" style={{ color: "var(--ds-text-subtle)" }}>
            Your account will unlock instantly upon submission.
            <br />
            All transfers are audited within 24 hours.
          </p>
        </form>
      </div>
    </div>
  );
}
