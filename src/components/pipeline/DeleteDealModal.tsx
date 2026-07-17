"use client";

import { useState } from "react";
import Sheet from "@/components/ui/Sheet";

interface Props {
  clientName: string;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

export default function DeleteDealModal({ clientName, onConfirm, onCancel }: Props) {
  const [loading, setLoading] = useState(false);

  async function handleConfirm() {
    setLoading(true);
    await onConfirm();
    setLoading(false);
  }

  return (
    <Sheet open onClose={onCancel}>
      <div className="px-6 pt-2 pb-6">
        <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: "var(--ds-danger-bg)" }}>
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="var(--ds-danger-text)" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </div>
        <h2 className="text-base font-bold text-center" style={{ color: "var(--ds-text-heading)" }}>Remove from pipeline?</h2>
        <p className="text-sm text-center mt-2 leading-relaxed" style={{ color: "var(--ds-text-subtle)" }}>
          Remove <span className="font-semibold" style={{ color: "var(--ds-text-body)" }}>{clientName}</span> from your pipeline?{" "}
          This cannot be undone.
        </p>
        <div className="flex gap-3 mt-6">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl border text-sm font-semibold transition-colors"
            style={{ borderColor: "var(--ds-border-medium)", color: "var(--ds-text-body)" }}
          >
            Keep
          </button>
          <button
            onClick={handleConfirm}
            disabled={loading}
            className="flex-1 py-2.5 rounded-xl active:scale-[0.97] text-sm font-semibold text-white transition-colors disabled:opacity-50"
            style={{ background: "var(--ds-danger)" }}
          >
            {loading ? "Removing…" : "Remove"}
          </button>
        </div>
      </div>
    </Sheet>
  );
}
