"use client";

import { useState, useEffect, useRef } from "react";
import type { DealDocument, DocStatus } from "@/types/crm";

interface Props {
  dealId: string;
}

const STATUS_CONFIG: Record<DocStatus, { label: string; color: string; next: DocStatus }> = {
  not_requested: { label: "Not Requested", color: "bg-gray-100 text-gray-500",      next: "requested" },
  requested:     { label: "Requested",     color: "bg-amber-100 text-amber-700",    next: "received"  },
  received:      { label: "Received",      color: "bg-green-100 text-green-700",    next: "not_requested" },
  rejected:      { label: "Rejected",      color: "bg-red-100 text-red-600",        next: "requested" },
  expired:       { label: "Expired",       color: "bg-orange-100 text-orange-700",  next: "requested" },
};

function relativeDate(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString("en-PH", { month: "short", day: "numeric" });
}

function isExpiringSoon(expires_at?: string): boolean {
  if (!expires_at) return false;
  const diff = new Date(expires_at).getTime() - Date.now();
  return diff > 0 && diff < 30 * 86400000;
}

export default function DocumentTracker({ dealId }: Props) {
  const [docs, setDocs]           = useState<DealDocument[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState("");
  const [showMissing, setShowMissing] = useState(false);
  const [saving, setSaving]       = useState<string | null>(null);
  const hasFetched = useRef<boolean>(false);

  useEffect(() => {
    if (hasFetched.current) return;
    fetch(`/api/deals/${dealId}/documents`)
      .then((r) => { if (!r.ok) throw new Error("api"); return r.json(); })
      .then((data) => { setDocs(Array.isArray(data) ? data : []); setLoading(false); hasFetched.current = true; })
      .catch(() => { setError("Failed to load documents"); setLoading(false); hasFetched.current = true; });
  }, [dealId]);

  async function cycleStatus(doc: DealDocument) {
    const nextStatus = STATUS_CONFIG[doc.status].next;
    setSaving(doc.doc_key);
    setDocs((prev) => prev.map((d) => d.doc_key === doc.doc_key ? { ...d, status: nextStatus } : d));

    try {
      const res = await fetch(`/api/deals/${dealId}/documents`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doc_key: doc.doc_key, status: nextStatus }),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setDocs((prev) => prev.map((d) => d.doc_key === doc.doc_key ? updated : d));
    } catch {
      setDocs((prev) => prev.map((d) => d.doc_key === doc.doc_key ? doc : d));
    } finally {
      setSaving(null);
    }
  }

  const received  = docs.filter((d) => d.status === "received").length;
  const total     = docs.length;
  const pct       = total > 0 ? Math.round((received / total) * 100) : 0;
  const displayed = showMissing ? docs.filter((d) => d.status !== "received") : docs;

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <div className="h-4 bg-gray-100 rounded animate-pulse w-40 mb-4" />
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-10 bg-gray-50 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <p className="text-sm text-red-500">{error}</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Documents</h2>
        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
          pct === 100 ? "bg-green-100 text-green-700" : "bg-orange-100 text-orange-700"
        }`}>
          {received}/{total} received
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 bg-gray-100 rounded-full mb-4 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${pct === 100 ? "bg-green-500" : "bg-[var(--ds-brand)]"}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Filter toggle */}
      {docs.some((d) => d.status !== "received") && (
        <button
          onClick={() => setShowMissing((v) => !v)}
          className={`mb-4 text-xs font-medium px-2.5 py-1 rounded-full transition-colors active:scale-95 ${
            showMissing
              ? "bg-[var(--ds-brand-soft)] text-[var(--ds-brand)]"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          {showMissing ? "Showing missing only" : "Show missing only"}
        </button>
      )}

      {/* Document rows */}
      <ul className="space-y-2">
        {displayed.map((doc) => {
          const cfg   = STATUS_CONFIG[doc.status];
          const isSav = saving === doc.doc_key;
          const expiring = isExpiringSoon(doc.expires_at);

          return (
            <li key={doc.doc_key} className="flex items-center gap-3 group">
              {/* Status chip — tap to cycle */}
              <button
                onClick={() => cycleStatus(doc)}
                disabled={isSav}
                className={`shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-full transition-all active:scale-95 ${cfg.color} ${isSav ? "opacity-50" : "hover:opacity-80"}`}
                title="Tap to change status"
              >
                {isSav ? "…" : cfg.label}
              </button>

              {/* Label */}
              <span className={`flex-1 text-sm leading-tight ${
                doc.status === "received" ? "text-gray-400 line-through" : "text-gray-700"
              }`}>
                {doc.label}
              </span>

              {/* Meta */}
              <div className="text-right shrink-0">
                {doc.status === "received" && doc.received_at && (
                  <span className="text-[11px] text-gray-300">{relativeDate(doc.received_at)}</span>
                )}
                {doc.status === "requested" && doc.requested_at && (
                  <span className="text-[11px] text-amber-400">since {relativeDate(doc.requested_at)}</span>
                )}
                {expiring && (
                  <span className="block text-[11px] text-orange-500 font-medium">
                    exp. {relativeDate(doc.expires_at)}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {displayed.length === 0 && showMissing && (
        <p className="text-sm text-gray-400 text-center py-4">All documents received!</p>
      )}

      {pct === 100 && (
        <div className="mt-4 flex items-center gap-2 text-green-700 bg-green-50 rounded-xl px-4 py-3">
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
          <span className="text-sm font-medium">All documents received — ready to proceed!</span>
        </div>
      )}
    </div>
  );
}
