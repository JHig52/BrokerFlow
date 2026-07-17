"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { DealDocument, DocStatus } from "@/types/crm";
import Skeleton from "@/components/ui/Skeleton";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useToast } from "@/components/ui/ToastProvider";
import { Icon } from "@/components/ui/Icon";

const STATUS_ORDER: DocStatus[] = ["not_requested", "requested", "received", "rejected", "expired"];

interface Props {
  dealId: string;
}

// F-03 semantic text tokens — only 4 slots exist (success/warning/danger/info),
// so "expired" collapses onto the same danger tone as "rejected" (both are
// blocked/needs-attention states); "requested" (amber) and "expired" (orange)
// used to be visually distinct hues, but no 5th token is authorized.
const STATUS_CONFIG: Record<DocStatus, { label: string; bg: string; text: string }> = {
  not_requested: { label: "Not Requested", bg: "var(--ds-bg-medium)",   text: "var(--ds-text-subtle)" },
  requested:     { label: "Requested",     bg: "var(--ds-warning-bg)",  text: "var(--ds-warning-text)" },
  received:      { label: "Received",      bg: "var(--ds-success-bg)", text: "var(--ds-success-text)" },
  rejected:      { label: "Rejected",      bg: "var(--ds-danger-bg)",  text: "var(--ds-danger-text)" },
  expired:       { label: "Expired",       bg: "var(--ds-danger-bg)",  text: "var(--ds-danger-text)" },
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
  const [openDoc, setOpenDoc]     = useState<{ docKey: string; rect: DOMRect } | null>(null);
  const hasFetched = useRef<boolean>(false);
  const { toast } = useToast();

  useEffect(() => {
    if (hasFetched.current) return;
    fetch(`/api/deals/${dealId}/documents`)
      .then((r) => { if (!r.ok) throw new Error("api"); return r.json(); })
      .then((data) => { setDocs(Array.isArray(data) ? data : []); setLoading(false); hasFetched.current = true; })
      .catch(() => { setError("Failed to load documents"); setLoading(false); hasFetched.current = true; });
  }, [dealId]);

  useEffect(() => {
    if (!openDoc) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape") setOpenDoc(null); };
    const onScroll = () => setOpenDoc(null);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [openDoc]);

  async function setDocStatus(doc: DealDocument, nextStatus: DocStatus) {
    setOpenDoc(null);
    if (nextStatus === doc.status) return;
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
      toast({
        message: "Couldn't update document status. Try again.",
        variant: "error",
        action: { label: "Retry", onClick: () => setDocStatus(doc, nextStatus) },
      });
    } finally {
      setSaving(null);
    }
  }

  const received  = docs.filter((d) => d.status === "received").length;
  const total     = docs.length;
  const pct       = total > 0 ? Math.round((received / total) * 100) : 0;
  const missingCount = total - received;

  if (loading) {
    return (
      <div className="rounded-2xl border p-5" style={{ background: "var(--ds-bg)", borderColor: "var(--ds-border)" }}>
        <Skeleton height={16} className="w-40 mb-4" />
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} height={40} radius="lg" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border p-5" style={{ background: "var(--ds-bg)", borderColor: "var(--ds-border)" }}>
        <p className="text-sm" style={{ color: "var(--ds-danger-text)" }}>{error}</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border p-5" style={{ background: "var(--ds-bg)", borderColor: "var(--ds-border)" }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="uppercase" style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--tracking-widest)", color: "var(--ds-text-subtle)" }}>Documents</h2>
        <span
          className="text-xs font-semibold px-2 py-0.5 rounded-full"
          style={pct === 100 ? { background: "var(--ds-success-bg)", color: "var(--ds-success-text)" } : { background: "var(--ds-warning-bg)", color: "var(--ds-warning-text)" }}
        >
          {received}/{total} received
        </span>
      </div>

      {/* Progress bar */}
      <div className="mb-4">
        <ProgressBar pct={pct} complete={pct === 100} />
      </div>

      {/* Filter toggle */}
      {docs.some((d) => d.status !== "received") && (
        <button
          onClick={() => setShowMissing((v) => !v)}
          className="mb-4 text-xs font-medium px-2.5 py-1 rounded-full transition-colors active:scale-95"
          style={showMissing ? { background: "var(--ds-brand-soft)", color: "var(--ds-brand)" } : { background: "var(--ds-bg-medium)", color: "var(--ds-text-body)" }}
        >
          {showMissing ? "Showing missing only" : "Show missing only"}
        </button>
      )}

      {/* Document rows — all rows stay mounted; "missing only" collapses the
          received ones via CSS instead of dropping them from the list, so
          the filter reads as a smooth fold rather than a hard cut. */}
      <ul>
        {docs.map((doc) => {
          const cfg   = STATUS_CONFIG[doc.status];
          const isSav = saving === doc.doc_key;
          const expiring = isExpiringSoon(doc.expires_at);
          const hidden = showMissing && doc.status === "received";

          return (
            <li key={doc.doc_key} className={`collapsible-row${hidden ? " is-leaving" : ""}`}>
            <div className="collapsible-row-inner flex items-center gap-3 group">
              {/* Status chip — tap to open the status dropdown */}
              <button
                onClick={(e) => setOpenDoc({ docKey: doc.doc_key, rect: e.currentTarget.getBoundingClientRect() })}
                disabled={isSav}
                aria-haspopup="listbox"
                aria-expanded={openDoc?.docKey === doc.doc_key}
                className="shrink-0 flex items-center gap-1 text-[11px] font-semibold pl-2 pr-1.5 py-0.5 rounded-full transition-all active:scale-95 pointer-fine:hover:opacity-80"
                style={{ background: cfg.bg, color: cfg.text, opacity: isSav ? 0.5 : 1 }}
                title="Tap to change status"
              >
                {isSav ? "…" : cfg.label}
                {!isSav && <Icon name="chevronDown" size={11} strokeWidth={2.5} />}
              </button>

              {/* Label */}
              <span
                className="flex-1 text-sm leading-tight"
                style={doc.status === "received" ? { color: "var(--ds-text-subtle)", textDecoration: "line-through" } : { color: "var(--ds-text-body)" }}
              >
                {doc.label}
              </span>

              {/* Meta */}
              <div className="text-right shrink-0">
                {doc.status === "received" && doc.received_at && (
                  <span className="text-[11px]" style={{ color: "var(--ds-text-subtle)" }}>{relativeDate(doc.received_at)}</span>
                )}
                {doc.status === "requested" && doc.requested_at && (
                  <span className="text-[11px]" style={{ color: "var(--ds-warning-text)" }}>since {relativeDate(doc.requested_at)}</span>
                )}
                {expiring && (
                  <span className="block text-[11px] font-medium" style={{ color: "var(--ds-warning-text)" }}>
                    exp. {relativeDate(doc.expires_at)}
                  </span>
                )}
              </div>
            </div>
            </li>
          );
        })}
      </ul>

      {missingCount === 0 && showMissing && (
        <p className="text-sm text-center py-4" style={{ color: "var(--ds-text-subtle)" }}>All documents received!</p>
      )}

      {pct === 100 && (
        <div className="mt-4 flex items-center gap-2 rounded-xl px-4 py-3" style={{ color: "var(--ds-success-text)", background: "var(--ds-success-bg)" }}>
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
          <span className="text-sm font-medium">All documents received. Ready to proceed!</span>
        </div>
      )}

      {openDoc && typeof document !== "undefined" && createPortal(
        (() => {
          const doc = docs.find((d) => d.doc_key === openDoc.docKey);
          if (!doc) return null;
          const { rect } = openDoc;
          const menuWidth = 168;
          const left = Math.min(rect.left, window.innerWidth - menuWidth - 8);
          return (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setOpenDoc(null)} />
              <div
                role="listbox"
                className="dropdown-menu fixed z-40 py-1 overflow-hidden"
                style={{
                  top: rect.bottom + 6,
                  left,
                  width: menuWidth,
                  background: "var(--ds-bg)",
                  border: "1px solid var(--ds-border)",
                  borderRadius: "var(--ds-radius-base)",
                  boxShadow: "var(--shadow-lg)",
                  "--dropdown-origin": "top left",
                } as React.CSSProperties}
              >
                {STATUS_ORDER.map((status) => {
                  const opt = STATUS_CONFIG[status];
                  const selected = status === doc.status;
                  return (
                    <button
                      key={status}
                      role="option"
                      aria-selected={selected}
                      onClick={() => setDocStatus(doc, status)}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs transition-colors min-h-[36px] pointer-fine:hover:bg-[var(--ds-bg-medium)]"
                      style={{ color: "var(--ds-text-body)" }}
                    >
                      <span className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: opt.text }} />
                        {opt.label}
                      </span>
                      {selected && <Icon name="check" size={12} strokeWidth={2.5} />}
                    </button>
                  );
                })}
              </div>
            </>
          );
        })(),
        document.body
      )}
    </div>
  );
}
