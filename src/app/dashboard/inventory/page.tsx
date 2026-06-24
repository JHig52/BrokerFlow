"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import dynamic from "next/dynamic";
import type { InventoryItem, InventoryStatus, InventoryUnitType } from "@/types/inventory";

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
            className="relative w-16 h-12 rounded-lg overflow-hidden bg-gray-100 border border-gray-200 shrink-0 hover:opacity-90 transition-opacity"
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

const STATUS_CONFIG: Record<InventoryStatus, { label: string; color: string; next: InventoryStatus }> = {
  available: { label: "Available", color: "bg-green-100 text-green-700",  next: "reserved"  },
  reserved:  { label: "Reserved",  color: "bg-amber-100 text-amber-700",  next: "sold"       },
  sold:      { label: "Sold",       color: "bg-gray-100 text-gray-500",   next: "available"  },
  for_lease: { label: "For Lease", color: "bg-[var(--ds-brand-soft)] text-[var(--ds-brand)]",    next: "available"  },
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
        className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
        aria-label="Unit options"
      >
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 top-8 z-50 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-1 overflow-hidden">
          <button
            onClick={() => { setOpen(false); onCreateDeal(); }}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[var(--ds-brand)] hover:bg-[var(--ds-brand-softer)] transition-colors font-medium"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Create Deal
          </button>
          <button
            onClick={() => { setOpen(false); onEdit(); }}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
            </svg>
            Edit Unit
          </button>
          <div className="h-px bg-gray-100 mx-2 my-1" />
          <button
            onClick={() => { setOpen(false); onDelete(); }}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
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
      <div className="modal-dialog relative bg-white rounded-2xl shadow-xl p-6 w-full max-w-sm text-center">
        <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-6 h-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
          </svg>
        </div>
        <h3 className="text-base font-bold text-gray-900 mb-1">Delete unit?</h3>
        <p className="text-sm text-gray-500 mb-5">
          Remove <strong>{item.project_name}</strong> ({item.developer}) from inventory? This cannot be undone.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Keep
          </button>
          <button
            onClick={handle}
            disabled={deleting}
            className="flex-1 py-3 rounded-xl bg-red-500 hover:bg-red-600 active:scale-[0.97] disabled:opacity-50 text-white text-sm font-semibold transition-colors"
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
      <div className="modal-sheet absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl p-5 pb-8">
        <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mb-5" />
        <h3 className="text-base font-bold text-gray-900 mb-1">Create Deal from Inventory</h3>
        <p className="text-sm text-gray-500 mb-4">
          Copy the unit details below, then add a new deal in your pipeline.
        </p>

        {/* Details card */}
        <div className="bg-gray-50 rounded-xl p-4 mb-4">
          <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">{item.developer}</p>
          <p className="text-sm font-semibold text-gray-900">{item.project_name}</p>
          <div className="flex flex-wrap gap-x-3 mt-1">
            {item.unit_type && <span className="text-xs text-gray-500">{item.unit_type}</span>}
            {item.floor_level && <span className="text-xs text-gray-500">Floor {item.floor_level}</span>}
            {item.price && <span className="text-xs font-semibold text-gray-700">{formatPrice(item.price)}</span>}
          </div>
          {item.notes && <p className="text-xs text-gray-400 mt-1.5">{item.notes}</p>}
        </div>

        <div className="flex flex-col gap-3">
          <button
            onClick={copyDetails}
            className={`flex items-center justify-center gap-2 w-full py-3 rounded-xl text-sm font-semibold border transition-colors ${
              copied
                ? "bg-green-50 border-green-200 text-green-700"
                : "bg-white border-gray-200 text-gray-700 hover:border-gray-300"
            }`}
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
            className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[var(--ds-brand)] hover:bg-[var(--ds-brand-strong)] active:scale-[0.98] text-white text-sm font-semibold transition-colors"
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
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-20">
        <div className="max-w-3xl mx-auto px-4 pt-8 pb-3">
          <div className="flex items-end justify-between mb-4">
            <div>
              <p className="text-[10px] font-bold tracking-[0.15em] uppercase text-gray-400 mb-1">BrokerFlow</p>
              <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 leading-none">Inventory</h1>
              {!loading && total > 0 && (
                <p className="text-xs text-gray-400 mt-1.5">
                  {total} unit{total === 1 ? "" : "s"} total
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleVerifyAll}
                disabled={verifying}
                className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl border border-gray-200 text-gray-600 hover:border-gray-300 hover:text-gray-700 disabled:opacity-50 cursor-pointer transition-colors min-h-[44px]"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {verifying ? "Updating…" : "Verify All"}
              </button>
              <button
                onClick={() => setShowImport(true)}
                className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2.5 rounded-xl border cursor-pointer transition-colors min-h-[44px]"
                style={{ color: "var(--ds-brand, #6C47FF)", borderColor: "var(--ds-brand-medium, #a78bfa)" }}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                </svg>
                Import CSV
              </button>
              <button
                onClick={() => setShowModal(true)}
                className="flex items-center gap-1.5 bg-[var(--ds-brand)] hover:bg-[var(--ds-brand-strong)] active:scale-[0.96] text-white text-sm font-bold px-4 py-2.5 rounded-xl transition-colors min-h-[44px]"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
                Add Unit
              </button>
            </div>
          </div>

          {/* Search bar */}
          <div className="relative mb-3">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 15.803 7.5 7.5 0 0015.803 15.803z" />
            </svg>
            <input
              type="text"
              placeholder="Search developer or project…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-9 py-2.5 text-sm bg-gray-100 rounded-xl border-0 focus:outline-none focus:ring-2 focus:ring-[var(--ds-brand)]"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-gray-400 hover:text-gray-600"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          {/* Filter pills */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {(["All", "available", "reserved", "sold", "for_lease"] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors active:scale-[0.95] capitalize ${
                  statusFilter === s
                    ? "bg-[var(--ds-brand)] text-white border-[var(--ds-brand)]"
                    : "bg-white text-gray-500 border-gray-200 hover:border-gray-300"
                }`}
              >
                {s === "All" ? "All Status" : STATUS_CONFIG[s].label}
              </button>
            ))}
            <div className="w-px bg-gray-200 shrink-0 mx-1" />
            {UNIT_TYPES.map((t) => (
              <button
                key={t}
                onClick={() => setUnitFilter(t)}
                className={`shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors active:scale-[0.95] ${
                  unitFilter === t
                    ? "bg-[var(--ds-brand)] text-white border-[var(--ds-brand)]"
                    : "bg-white text-gray-500 border-gray-200 hover:border-gray-300"
                }`}
              >
                {t === "All" ? "All Types" : t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-3xl mx-auto px-4 py-4">
        {loading && (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-100 p-4 animate-pulse">
                <div className="h-4 bg-gray-100 rounded w-2/3 mb-2" />
                <div className="h-3 bg-gray-100 rounded w-1/3" />
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="text-center py-16">
            <p className="text-sm text-red-500">{error}</p>
            <button onClick={() => window.location.reload()} className="mt-3 text-sm text-[var(--ds-brand)] hover:underline">
              Retry
            </button>
          </div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div className="text-center py-16">
            {items.length === 0 ? (
              <>
                <p className="text-3xl mb-3">🏢</p>
                <p className="text-base font-semibold text-gray-700">No units yet</p>
                <p className="text-sm text-gray-400 mt-1 mb-4">
                  Add units manually or connect Make.com to auto-import from developer emails.
                </p>
                <button
                  onClick={() => setShowModal(true)}
                  className="bg-[var(--ds-brand)] text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-[var(--ds-brand-strong)] active:scale-[0.97] transition-colors"
                >
                  Add First Unit
                </button>
              </>
            ) : (
              <>
                <p className="text-2xl mb-3">🔍</p>
                <p className="text-sm font-medium text-gray-600">No results</p>
                <p className="text-xs text-gray-400 mt-1">Try adjusting your filters or search.</p>
              </>
            )}
          </div>
        )}

        {!loading && !error && filtered.length > 0 && (
          <>
            <p className="text-xs text-gray-400 mb-3">
              Showing {filtered.length} of {total} unit{total === 1 ? "" : "s"}
            </p>
            <div className="space-y-2.5">
              {filtered.map((item) => {
                const st = STATUS_CONFIG[item.status];
                const outdated = isOutdated(item.last_updated);
                const isOwn = !currentUserId || item.user_id === currentUserId;
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-gray-100 p-4 hover:border-gray-200 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide leading-none mb-0.5">
                          {item.developer}
                        </p>
                        <h3 className="text-sm font-bold text-gray-900 leading-tight">
                          {item.project_name}
                        </h3>

                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1.5">
                          {item.unit_type && (
                            <span className="text-xs text-gray-500">{item.unit_type}</span>
                          )}
                          {item.floor_level && (
                            <span className="text-xs text-gray-500">Floor {item.floor_level}</span>
                          )}
                          {item.price && (
                            <span className="text-xs font-semibold text-gray-700">
                              {formatPrice(item.price)}
                            </span>
                          )}
                        </div>

                        {item.notes && (
                          <p className="text-xs text-gray-400 mt-1.5 line-clamp-2">{item.notes}</p>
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
                              className={`text-[11px] font-semibold px-2.5 py-1 rounded-full transition-opacity ${st.color} ${
                                togglingId === item.id ? "opacity-50" : "hover:opacity-80 active:scale-95"
                              }`}
                            >
                              {st.label}
                            </button>
                          ) : (
                            <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${st.color}`}>
                              {st.label}
                            </span>
                          )}

                          {outdated && (
                            <span className="text-[10px] font-semibold text-amber-600 flex items-center gap-0.5">
                              ⚠ May be outdated
                            </span>
                          )}

                          {isInTeam && item.user_id === currentUserId && (
                            <button
                              onClick={() => handleTeamVisibleToggle(item)}
                              disabled={togglingTeamId === item.id}
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border transition-colors disabled:opacity-50 ${
                                item.team_visible
                                  ? "bg-[var(--ds-brand-softer)] border-[var(--ds-brand-medium)] text-[var(--ds-brand)]"
                                  : "bg-gray-50 border-gray-200 text-gray-400"
                              }`}
                            >
                              {item.team_visible ? "Team Visible" : "Private"}
                            </button>
                          )}

                          <span className="text-[10px] text-gray-300 ml-auto">
                            {timeAgo(item.last_updated)}
                          </span>
                        </div>
                      </div>

                      {/* Share + Menu buttons */}
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleShare(item)}
                          className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg cursor-pointer transition-colors ${
                            copiedId === item.id
                              ? "bg-green-100 text-green-600"
                              : "text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                          }`}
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
                  </div>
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
