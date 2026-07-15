"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import dynamic from "next/dynamic";
import type { InventoryItem, InventoryStatus, InventoryUnitType } from "@/types/inventory";
import PageHeader from "@/components/ui/PageHeader";
import Card from "@/components/ui/Card";
import SearchInput from "@/components/ui/SearchInput";
import FilterPill from "@/components/ui/FilterPill";
import Skeleton from "@/components/ui/Skeleton";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/ToastProvider";

const AddInventoryModal = dynamic(
  () => import("@/components/inventory/AddInventoryModal"),
  { ssr: false }
);

const CSVImportModal = dynamic(
  () => import("@/components/inventory/CSVImportModal"),
  { ssr: false }
);

// ─── Photo lightbox ───────────────────────────────────────────────────────────

function PhotoLightbox({ urls, startIdx, onClose }: { urls: string[]; startIdx: number; onClose: () => void }) {
  const [idx, setIdx] = useState(startIdx);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setIdx((i) => Math.min(i + 1, urls.length - 1));
      if (e.key === "ArrowLeft")  setIdx((i) => Math.max(i - 1, 0));
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose, urls.length]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90"
      onClick={onClose}
    >
      {/* Close */}
      <button
        className="absolute top-4 right-4 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors z-10"
        onClick={onClose}
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      {/* Prev */}
      {idx > 0 && (
        <button
          className="absolute left-4 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors z-10"
          onClick={(e) => { e.stopPropagation(); setIdx((i) => i - 1); }}
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
        </button>
      )}

      {/* Image */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={urls[idx]}
        alt={`Photo ${idx + 1}`}
        className="max-w-full max-h-full object-contain"
        onClick={(e) => e.stopPropagation()}
        style={{ maxHeight: "90vh", maxWidth: "90vw" }}
      />

      {/* Next */}
      {idx < urls.length - 1 && (
        <button
          className="absolute right-4 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors z-10"
          onClick={(e) => { e.stopPropagation(); setIdx((i) => i + 1); }}
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
          </svg>
        </button>
      )}

      {/* Counter */}
      {urls.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white/60 text-xs font-medium">
          {idx + 1} / {urls.length}
        </div>
      )}
    </div>
  );
}

// ─── Photo strip (card thumbnail row) ────────────────────────────────────────

function PhotoStrip({ urls }: { urls: string[] }) {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  if (!urls || urls.length === 0) return null;

  const visible = urls.slice(0, 3);
  const overflow = urls.length - visible.length;

  return (
    <>
      <div className="flex gap-1.5 mt-2.5">
        {visible.map((url, i) => (
          <button
            key={i}
            type="button"
            onClick={(e) => { e.stopPropagation(); setLightboxIdx(i); }}
            className="relative w-16 h-12 rounded-lg overflow-hidden shrink-0 transition-opacity pointer-fine:hover:opacity-90"
            style={{ background: "var(--ds-bg-medium)", border: "1px solid var(--ds-border)" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
            {i === visible.length - 1 && overflow > 0 && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <span className="text-white text-xs font-bold">+{overflow}</span>
              </div>
            )}
          </button>
        ))}
      </div>

      {lightboxIdx !== null && (
        <PhotoLightbox urls={urls} startIdx={lightboxIdx} onClose={() => setLightboxIdx(null)} />
      )}
    </>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const UNIT_TYPES: Array<InventoryUnitType | "All"> = [
  "All", "Studio", "1BR", "2BR", "3BR", "Penthouse", "Commercial", "Parking",
];

const STATUS_CYCLE: InventoryStatus[] = ["available", "reserved", "sold"];

const STATUS_CONFIG: Record<InventoryStatus, { label: string; bg: string; text: string; next: InventoryStatus }> = {
  available: { label: "Available", bg: "var(--ds-success-bg)",   text: "var(--ds-success-text)", next: "reserved"  },
  reserved:  { label: "Reserved",   bg: "var(--ds-warning-bg)",   text: "var(--ds-warning-text)", next: "sold"      },
  sold:      { label: "Sold",       bg: "var(--ds-bg-medium)",    text: "var(--ds-text-subtle)",  next: "available" },
  for_lease: { label: "For Lease",  bg: "var(--ds-brand-soft)",   text: "var(--ds-brand)",         next: "available" },
};

function formatPrice(centavos: number | null): string {
  if (!centavos) return "—";
  const php = centavos / 100;
  if (php >= 1_000_000) return `₱${(php / 1_000_000).toFixed(2)}M`;
  if (php >= 1_000)     return `₱${(php / 1_000).toFixed(0)}K`;
  return `₱${php.toLocaleString("en-PH")}`;
}

function isOutdated(iso: string): boolean {
  return Date.now() - new Date(iso).getTime() > 7 * 24 * 60 * 60 * 1000;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7)  return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

function formatShareText(item: InventoryItem): string {
  const price = item.price
    ? `₱${(item.price / 100).toLocaleString("en-PH")}`
    : "Price on request";
  return [
    `${item.developer} — ${item.project_name}${item.unit_type ? ` (${item.unit_type})` : ""}`,
    `${item.unit_no ? item.unit_no + " | " : ""}${price}`,
    item.notes ? `\n${item.notes}` : null,
  ].filter(Boolean).join("\n");
}

// ─── Card menu ────────────────────────────────────────────────────────────────

interface CardMenuProps {
  item: InventoryItem;
  onEdit: () => void;
  onDelete: () => void;
  onCreateDeal: () => void;
}

function CardMenu({ item, onEdit, onDelete, onCreateDeal }: CardMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-colors pointer-fine:hover:bg-[var(--ds-bg-medium)]"
        style={{ color: "var(--ds-text-subtle)" }}
        aria-label="Unit options"
      >
        <Icon name="dots" size={16} />
      </button>

      {open && (
        <div
          className="absolute right-0 top-8 z-50 w-48 py-1 overflow-hidden"
          style={{ background: "var(--ds-bg)", border: "1px solid var(--ds-border)", borderRadius: "var(--ds-radius-base)", boxShadow: "var(--shadow-lg)" }}
        >
          <button
            onClick={() => { setOpen(false); onCreateDeal(); }}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium transition-colors pointer-fine:hover:bg-[var(--ds-brand-softer)]"
            style={{ color: "var(--ds-brand)" }}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Create Deal
          </button>
          <button
            onClick={() => { setOpen(false); onEdit(); }}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors pointer-fine:hover:bg-[var(--ds-bg-medium)]"
            style={{ color: "var(--ds-text-body)" }}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="var(--ds-text-subtle)" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
            </svg>
            Edit Unit
          </button>
          <div className="h-px mx-2 my-1" style={{ background: "var(--ds-border)" }} />
          <button
            onClick={() => { setOpen(false); onDelete(); }}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors pointer-fine:hover:bg-[var(--ds-danger-bg)]"
            style={{ color: "var(--ds-danger-text)" }}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
            </svg>
            Delete Unit
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Delete confirmation ──────────────────────────────────────────────────────

interface DeleteModalProps {
  item: InventoryItem;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

function DeleteModal({ item, onConfirm, onClose }: DeleteModalProps) {
  const [deleting, setDeleting] = useState(false);

  async function handle() {
    setDeleting(true);
    await onConfirm();
    setDeleting(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="modal-backdrop absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="modal-dialog relative rounded-2xl p-6 w-full max-w-sm text-center" style={{ background: "var(--ds-bg)", boxShadow: "var(--shadow-xl)" }}>
        <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: "var(--ds-danger-bg)" }}>
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="var(--ds-danger-text)" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
          </svg>
        </div>
        <h3 className="text-base font-bold mb-1" style={{ color: "var(--ds-text-heading)" }}>Delete unit?</h3>
        <p className="text-sm mb-5" style={{ color: "var(--ds-text-subtle)" }}>
          Remove <strong>{item.project_name}</strong> ({item.developer}) from inventory? This cannot be undone.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-xl border text-sm font-semibold transition-colors pointer-fine:hover:bg-[var(--ds-bg-medium)]"
            style={{ borderColor: "var(--ds-border-medium)", color: "var(--ds-text-body)" }}
          >
            Keep
          </button>
          <button
            onClick={handle}
            disabled={deleting}
            className="flex-1 py-3 rounded-xl active:scale-[0.97] disabled:opacity-50 text-white text-sm font-semibold transition-colors"
            style={{ background: "var(--ds-danger)" }}
          >
            {deleting ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Create Deal modal (pre-fill hint) ───────────────────────────────────────

interface CreateDealSheetProps {
  item: InventoryItem;
  onClose: () => void;
}

function CreateDealSheet({ item, onClose }: CreateDealSheetProps) {
  const [copied, setCopied] = useState(false);

  const details = [
    item.developer,
    item.project_name,
    item.unit_type ?? "",
    item.floor_level ? `Floor ${item.floor_level}` : "",
    item.price ? formatPrice(item.price) : "",
  ].filter(Boolean).join(" · ");

  function copyDetails() {
    navigator.clipboard.writeText(details).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  return (
    <div className="fixed inset-0 z-50">
      <div className="modal-backdrop absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="modal-sheet absolute bottom-0 left-0 right-0 rounded-t-3xl p-5 pb-8" style={{ background: "var(--ds-bg)" }}>
        <div className="w-10 h-1 rounded-full mx-auto mb-5" style={{ background: "var(--ds-border-medium)" }} />
        <h3 className="text-base font-bold mb-1" style={{ color: "var(--ds-text-heading)" }}>Create Deal from Inventory</h3>
        <p className="text-sm mb-4" style={{ color: "var(--ds-text-subtle)" }}>
          Copy the unit details below, then add a new deal in your pipeline.
        </p>

        {/* Details card */}
        <div className="rounded-xl p-4 mb-4" style={{ background: "var(--ds-bg-soft)" }}>
          <p className="text-[11px] font-semibold uppercase tracking-wide mb-1" style={{ color: "var(--ds-text-subtle)" }}>{item.developer}</p>
          <p className="text-sm font-semibold" style={{ color: "var(--ds-text-heading)" }}>{item.project_name}</p>
          <div className="flex flex-wrap gap-x-3 mt-1">
            {item.unit_type && <span className="text-xs" style={{ color: "var(--ds-text-subtle)" }}>{item.unit_type}</span>}
            {item.floor_level && <span className="text-xs" style={{ color: "var(--ds-text-subtle)" }}>Floor {item.floor_level}</span>}
            {item.price && <span className="text-xs font-semibold" style={{ color: "var(--ds-text-body)" }}>{formatPrice(item.price)}</span>}
          </div>
          {item.notes && <p className="text-xs mt-1.5" style={{ color: "var(--ds-text-subtle)" }}>{item.notes}</p>}
        </div>

        <div className="flex flex-col gap-3">
          <button
            onClick={copyDetails}
            className="flex items-center justify-center gap-2 w-full py-3 rounded-xl text-sm font-semibold border transition-colors"
            style={
              copied
                ? { background: "var(--ds-success-bg)", borderColor: "var(--ds-success-border)", color: "var(--ds-success-text)" }
                : { background: "var(--ds-bg)", borderColor: "var(--ds-border-medium)", color: "var(--ds-text-body)" }
            }
          >
            {copied ? (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
                Copied!
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
                </svg>
                Copy Unit Details
              </>
            )}
          </button>
          <a
            href="/dashboard/pipeline"
            className="flex items-center justify-center gap-2 w-full py-3 rounded-xl active:scale-[0.98] text-white text-sm font-semibold transition-colors"
            style={{ background: "var(--ds-brand)" }}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Go to Pipeline → Add Deal
          </a>
        </div>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function InventoryPage() {
  const [items, setItems]           = useState<InventoryItem[]>([]);
  const [total, setTotal]           = useState(0);
  const [page, setPage]             = useState(0);
  const [hasMore, setHasMore]       = useState(false);
  const [loading, setLoading]       = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError]           = useState("");
  const [showModal, setShowModal]   = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [editItem, setEditItem]     = useState<InventoryItem | null>(null);
  const [deleteItem, setDeleteItem] = useState<InventoryItem | null>(null);
  const [createDealItem, setCreateDealItem] = useState<InventoryItem | null>(null);
  const [search, setSearch]         = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [unitFilter, setUnitFilter]     = useState<InventoryUnitType | "All">("All");
  const [statusFilter, setStatusFilter] = useState<InventoryStatus | "All">("All");
  const [togglingId, setTogglingId]           = useState<string | null>(null);
  const [togglingTeamId, setTogglingTeamId]   = useState<string | null>(null);
  const [isInTeam, setIsInTeam]               = useState(false);
  const [currentUserId, setCurrentUserId]     = useState<string | null>(null);
  const [verifying, setVerifying]             = useState(false);
  const [copiedId, setCopiedId]               = useState<string | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Debounce search input 300ms
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  // Fetch team membership + current user id on mount
  useEffect(() => {
    fetch("/api/team/members")
      .then((r) => r.ok ? r.json() : null)
      .then((d: { isOwner: boolean; isMember: boolean; currentUserId?: string } | null) => {
        if (d && (d.isOwner || d.isMember)) setIsInTeam(true);
        if (d?.currentUserId) setCurrentUserId(d.currentUserId);
      })
      .catch(() => {});
  }, []);

  function buildUrl(p: number) {
    const params = new URLSearchParams({ page: String(p) });
    if (debouncedSearch)          params.set("q",          debouncedSearch);
    if (unitFilter   !== "All")   params.set("unit_type",  unitFilter);
    if (statusFilter !== "All")   params.set("status",     statusFilter);
    return `/api/inventory?${params}`;
  }

  // Reset + fetch page 0 when filters change
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setLoading(true);
    setError("");
    setPage(0);
    /* eslint-enable react-hooks/set-state-in-effect */
    fetch(buildUrl(0))
      .then((r) => { if (!r.ok) throw new Error(`Server error ${r.status}`); return r.json(); })
      .then(({ data, total: t, hasMore: more }: { data: InventoryItem[]; total: number; hasMore: boolean }) => {
        setItems(data);
        setTotal(t);
        setHasMore(more);
        setLoading(false);
      })
      .catch(() => { setError("Couldn't load inventory"); setLoading(false); });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, unitFilter, statusFilter]);

  // Load next page and append
  const loadMore = useCallback(() => {
    if (loadingMore || !hasMore) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    fetch(buildUrl(nextPage))
      .then((r) => r.json())
      .then(({ data, hasMore: more }: { data: InventoryItem[]; hasMore: boolean }) => {
        setItems((prev) => [...prev, ...data]);
        setHasMore(more);
        setPage(nextPage);
        setLoadingMore(false);
      })
      .catch(() => setLoadingMore(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadingMore, hasMore, page, debouncedSearch, unitFilter, statusFilter]);

  // Infinite scroll via IntersectionObserver
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) loadMore(); },
      { rootMargin: "200px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [loadMore]);

  // filtered is now just items (server already filtered); useMemo for reference stability
  const filtered = useMemo(() => items, [items]);

  // ── Status quick-toggle (tap badge) ──────────────────────────────────────
  async function handleStatusToggle(item: InventoryItem) {
    if (togglingId) return;
    const next = STATUS_CONFIG[item.status].next;
    setTogglingId(item.id);
    // Optimistic update
    setItems((prev) => prev.map((i) => i.id === item.id ? { ...i, status: next } : i));
    try {
      const res = await fetch(`/api/inventory/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          developer: item.developer,
          project_name: item.project_name,
          status: next,
        }),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setItems((prev) => prev.map((i) => i.id === item.id ? updated : i));
    } catch {
      // Revert on failure
      setItems((prev) => prev.map((i) => i.id === item.id ? { ...i, status: item.status } : i));
      toast({
        message: "Couldn't update status. Try again.",
        variant: "error",
        action: { label: "Retry", onClick: () => handleStatusToggle(item) },
      });
    } finally {
      setTogglingId(null);
    }
  }

  // ── Team visible toggle ───────────────────────────────────────────────────
  async function handleTeamVisibleToggle(item: InventoryItem) {
    if (togglingTeamId) return;
    const next = !item.team_visible;
    setTogglingTeamId(item.id);
    setItems((prev) => prev.map((i) => i.id === item.id ? { ...i, team_visible: next } : i));
    try {
      const res = await fetch(`/api/inventory/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ developer: item.developer, project_name: item.project_name, team_visible: next }),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setItems((prev) => prev.map((i) => i.id === item.id ? updated : i));
    } catch {
      setItems((prev) => prev.map((i) => i.id === item.id ? { ...i, team_visible: item.team_visible } : i));
      toast({
        message: "Couldn't update team visibility. Try again.",
        variant: "error",
        action: { label: "Retry", onClick: () => handleTeamVisibleToggle(item) },
      });
    } finally {
      setTogglingTeamId(null);
    }
  }

  // ── Verify all ────────────────────────────────────────────────────────────
  async function handleVerifyAll() {
    if (!window.confirm("Update all units to verified today?")) return;
    setVerifying(true);
    try {
      const res = await fetch("/api/inventory", { method: "PATCH" });
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      // Refresh the list
      setItems([]);
      setPage(0);
      setLoading(true);
      fetch(buildUrl(0))
        .then((r) => r.json())
        .then(({ data, total: t, hasMore: more }: { data: InventoryItem[]; total: number; hasMore: boolean }) => {
          setItems(data);
          setTotal(t);
          setHasMore(more);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    } catch (err) {
      console.error(err);
    } finally {
      setVerifying(false);
    }
  }

  // ── Share item ─────────────────────────────────────────────────────────────
  async function handleShare(item: InventoryItem) {
    const text = formatShareText(item);
    if (navigator.share) {
      try {
        await navigator.share({ title: item.project_name, text });
      } catch {
        /* user cancelled */
      }
    } else {
      try {
        await navigator.clipboard.writeText(text);
        setCopiedId(item.id);
        setTimeout(() => setCopiedId(null), 1500);
      } catch {
        /* clipboard not available */
      }
    }
  }

  // ── Add / Edit ────────────────────────────────────────────────────────────
  function handleSaved(saved: InventoryItem) {
    if (editItem) {
      setItems((prev) => prev.map((i) => i.id === saved.id ? saved : i));
      setEditItem(null);
    } else {
      setItems((prev) => [saved, ...prev]);
      setShowModal(false);
    }
  }

  // ── Delete ────────────────────────────────────────────────────────────────
  async function handleDeleteConfirm() {
    if (!deleteItem) return;
    const res = await fetch(`/api/inventory/${deleteItem.id}`, { method: "DELETE" });
    if (res.ok || res.status === 204) {
      setItems((prev) => prev.filter((i) => i.id !== deleteItem.id));
      setDeleteItem(null);
    }
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--ds-bg-soft)" }}>
      <PageHeader
        title="Inventory"
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={handleVerifyAll}
              disabled={verifying}
              className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl border disabled:opacity-50 cursor-pointer transition-colors min-h-[44px] pointer-fine:hover:border-[var(--ds-border-medium)]"
              style={{ borderColor: "var(--ds-border)", color: "var(--ds-text-body)" }}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {verifying ? "Updating…" : "Verify All"}
            </button>
            <button
              onClick={() => setShowImport(true)}
              className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2.5 rounded-xl border cursor-pointer transition-colors min-h-[44px]"
              style={{ color: "var(--ds-brand)", borderColor: "var(--ds-brand-medium)" }}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
              </svg>
              Import CSV
            </button>
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-1.5 active:scale-[0.96] text-white text-sm font-bold px-4 py-2.5 rounded-xl transition-colors min-h-[44px]"
              style={{ background: "var(--ds-brand)" }}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              Add Unit
            </button>
          </div>
        }
      >
        {!loading && total > 0 && (
          <p className="text-xs mt-1.5" style={{ color: "var(--ds-text-subtle)" }}>
            {total} unit{total === 1 ? "" : "s"} total
          </p>
        )}

        {/* Search bar */}
        <div className="mt-4 mb-3">
          <SearchInput value={search} onChange={setSearch} placeholder="Search developer or project…" ariaLabel="Search inventory" />
        </div>

        {/* Filter pills */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {(["All", "available", "reserved", "sold", "for_lease"] as const).map((s) => (
            <FilterPill key={s} active={statusFilter === s} onClick={() => setStatusFilter(s)}>
              {s === "All" ? "All Status" : STATUS_CONFIG[s].label}
            </FilterPill>
          ))}
          <div className="w-px shrink-0 mx-1" style={{ background: "var(--ds-border)" }} />
          {UNIT_TYPES.map((t) => (
            <FilterPill key={t} active={unitFilter === t} onClick={() => setUnitFilter(t)}>
              {t === "All" ? "All Types" : t}
            </FilterPill>
          ))}
        </div>
      </PageHeader>

      {/* Content */}
      <div className="max-w-2xl mx-auto px-4 py-4">
        {loading && (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Card key={i} padding="md" radius="lg">
                <Skeleton height={16} className="w-2/3 mb-2" />
                <Skeleton height={12} className="w-1/3" />
              </Card>
            ))}
          </div>
        )}

        {error && (
          <div className="text-center py-16">
            <p className="text-sm" style={{ color: "var(--ds-danger-text)" }}>{error}</p>
            <button onClick={() => window.location.reload()} className="mt-3 text-sm hover:underline" style={{ color: "var(--ds-brand)" }}>
              Retry
            </button>
          </div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div className="text-center py-16">
            {items.length === 0 ? (
              <>
                <p className="text-base font-semibold" style={{ color: "var(--ds-text-body)" }}>No units yet</p>
                <p className="text-sm mt-1 mb-4" style={{ color: "var(--ds-text-subtle)" }}>
                  Add units manually or connect Make.com to auto-import from developer emails.
                </p>
                <button
                  onClick={() => setShowModal(true)}
                  className="text-white text-sm font-semibold px-5 py-2.5 rounded-xl active:scale-[0.97] transition-colors"
                  style={{ background: "var(--ds-brand)" }}
                >
                  Add First Unit
                </button>
              </>
            ) : (
              <>
                <svg className="w-8 h-8 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="var(--ds-text-subtle)" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                </svg>
                <p className="text-sm font-medium" style={{ color: "var(--ds-text-body)" }}>No results</p>
                <p className="text-xs mt-1" style={{ color: "var(--ds-text-subtle)" }}>Try adjusting your filters or search.</p>
              </>
            )}
          </div>
        )}

        {!loading && !error && filtered.length > 0 && (
          <>
            <p className="text-xs mb-3" style={{ color: "var(--ds-text-subtle)" }}>
              Showing {filtered.length} of {total} unit{total === 1 ? "" : "s"}
            </p>
            <div className="space-y-2.5">
              {filtered.map((item) => {
                const st = STATUS_CONFIG[item.status];
                const outdated = isOutdated(item.last_updated);
                const isOwn = !currentUserId || item.user_id === currentUserId;
                return (
                  <Card key={item.id} padding="md" radius="lg" interactive>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wide leading-none mb-0.5" style={{ color: "var(--ds-text-subtle)" }}>
                          {item.developer}
                        </p>
                        <h3 className="text-sm font-bold leading-tight" style={{ color: "var(--ds-text-heading)" }}>
                          {item.project_name}
                        </h3>

                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1.5">
                          {item.unit_type && (
                            <span className="text-xs" style={{ color: "var(--ds-text-subtle)" }}>{item.unit_type}</span>
                          )}
                          {item.floor_level && (
                            <span className="text-xs" style={{ color: "var(--ds-text-subtle)" }}>Floor {item.floor_level}</span>
                          )}
                          {item.price && (
                            <span className="text-xs font-semibold" style={{ color: "var(--ds-text-body)" }}>
                              {formatPrice(item.price)}
                            </span>
                          )}
                        </div>

                        {item.notes && (
                          <p className="text-xs mt-1.5 line-clamp-2" style={{ color: "var(--ds-text-subtle)" }}>{item.notes}</p>
                        )}

                        {/* Photo thumbnails */}
                        {item.photo_urls && item.photo_urls.length > 0 && (
                          <PhotoStrip urls={item.photo_urls} />
                        )}

                        <div className="flex items-center gap-3 mt-2">
                          {/* Status badge — tappable only for own items */}
                          {isOwn ? (
                            <button
                              onClick={() => handleStatusToggle(item)}
                              disabled={togglingId === item.id}
                              title="Tap to change status"
                              className="text-[11px] font-semibold px-2.5 py-1 rounded-full transition-opacity pointer-fine:hover:opacity-80 active:scale-95"
                              style={{ background: st.bg, color: st.text, opacity: togglingId === item.id ? 0.5 : 1 }}
                            >
                              {st.label}
                            </button>
                          ) : (
                            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full" style={{ background: st.bg, color: st.text }}>
                              {st.label}
                            </span>
                          )}

                          {outdated && (
                            <span className="text-[10px] font-semibold flex items-center gap-0.5" style={{ color: "var(--ds-warning-text)" }}>
                              <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                              </svg>
                              May be outdated
                            </span>
                          )}

                          {isInTeam && item.user_id === currentUserId && (
                            <button
                              onClick={() => handleTeamVisibleToggle(item)}
                              disabled={togglingTeamId === item.id}
                              className="text-[10px] font-semibold px-2 py-0.5 rounded-full border transition-colors disabled:opacity-50"
                              style={
                                item.team_visible
                                  ? { background: "var(--ds-brand-softer)", borderColor: "var(--ds-brand-medium)", color: "var(--ds-brand)" }
                                  : { background: "var(--ds-bg-soft)", borderColor: "var(--ds-border)", color: "var(--ds-text-subtle)" }
                              }
                            >
                              {item.team_visible ? "Team Visible" : "Private"}
                            </button>
                          )}

                          <span className="text-[10px] ml-auto" style={{ color: "var(--ds-text-subtle)" }}>
                            {timeAgo(item.last_updated)}
                          </span>
                        </div>
                      </div>

                      {/* Share + Menu buttons */}
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleShare(item)}
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg cursor-pointer transition-colors pointer-fine:hover:bg-[var(--ds-bg-medium)]"
                          style={copiedId === item.id ? { background: "var(--ds-success-bg)", color: "var(--ds-success-text)" } : { color: "var(--ds-text-subtle)" }}
                          title={copiedId === item.id ? "Copied!" : "Share"}
                        >
                          {copiedId === item.id ? (
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                            </svg>
                          ) : (
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
                            </svg>
                          )}
                        </button>

                        {/* 3-dot menu — own items only */}
                        {isOwn && (
                          <CardMenu
                            item={item}
                            onEdit={() => setEditItem(item)}
                            onDelete={() => setDeleteItem(item)}
                            onCreateDeal={() => setCreateDealItem(item)}
                          />
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>

            {/* Infinite scroll sentinel */}
            <div ref={sentinelRef} className="h-1" />
            {loadingMore && (
              <div className="flex justify-center py-6">
                <svg className="w-5 h-5 text-[var(--ds-brand-medium)] animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z"/>
                </svg>
              </div>
            )}
          </>
        )}
      </div>

      {/* Add modal */}
      {showModal && (
        <AddInventoryModal onAdded={handleSaved} onClose={() => setShowModal(false)} />
      )}

      {/* Edit modal */}
      {editItem && (
        <AddInventoryModal
          editItem={editItem}
          onAdded={handleSaved}
          onClose={() => setEditItem(null)}
        />
      )}

      {/* Delete confirmation */}
      {deleteItem && (
        <DeleteModal
          item={deleteItem}
          onConfirm={handleDeleteConfirm}
          onClose={() => setDeleteItem(null)}
        />
      )}

      {/* Create Deal sheet */}
      {createDealItem && (
        <CreateDealSheet item={createDealItem} onClose={() => setCreateDealItem(null)} />
      )}

      {/* CSV Import modal */}
      {showImport && (
        <CSVImportModal
          onClose={() => setShowImport(false)}
          onImported={() => {
            setShowImport(false);
            // Trigger a full refresh by resetting state
            setItems([]);
            setPage(0);
            setLoading(true);
            fetch(buildUrl(0))
              .then((r) => r.json())
              .then(({ data, total: t, hasMore: more }: { data: InventoryItem[]; total: number; hasMore: boolean }) => {
                setItems(data);
                setTotal(t);
                setHasMore(more);
                setLoading(false);
              })
              .catch(() => setLoading(false));
          }}
        />
      )}
    </div>
  );
}
