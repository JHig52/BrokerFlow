"use client";

import { useState } from "react";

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
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="modal-backdrop absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={onCancel} />
      <div className="modal-dialog relative w-full max-w-sm bg-white rounded-2xl shadow-xl p-6">
        <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
          <svg className="w-6 h-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </div>
        <h2 className="text-base font-bold text-gray-900 text-center">Remove from pipeline?</h2>
        <p className="text-sm text-gray-500 text-center mt-2 leading-relaxed">
          Remove <span className="font-semibold text-gray-700">{clientName}</span> from your pipeline?{" "}
          This cannot be undone.
        </p>
        <div className="flex gap-3 mt-6">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors"
          >
            Keep
          </button>
          <button
            onClick={handleConfirm}
            disabled={loading}
            className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 active:scale-[0.97] text-sm font-semibold text-white transition-colors disabled:opacity-50"
          >
            {loading ? "Removing…" : "Remove"}
          </button>
        </div>
      </div>
    </div>
  );
}
