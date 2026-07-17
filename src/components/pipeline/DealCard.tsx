"use client";

import { useEffect, useRef, useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Link from "next/link";
import type { Deal } from "@/types/deals";
import { Icon } from "@/components/ui/Icon";

interface Props {
  deal: Deal;
  isDragging?: boolean;
  onDelete?: (id: string) => void;
  onArchive?: (id: string) => void;
  onMarkContacted?: (id: string) => void;
  searchQuery?: string;
  cardIndex?: number;
  hasOverdueAction?: boolean;
  animateEntrance?: boolean;
}

function daysPillStyle(days: number, stage: string): React.CSSProperties {
  if (stage === "turned_over") return { background: "var(--ds-bg-medium)", color: "var(--ds-text-subtle)" };
  if (days < 7)  return { background: "var(--ds-success-bg)", color: "var(--ds-success-text)" };
  if (days < 14) return { background: "var(--ds-warning-bg)", color: "var(--ds-warning-text)" };
  return { background: "var(--ds-danger-bg)", color: "var(--ds-danger-text)" };
}

function daysInStage(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}

function highlight(text: string, query: string) {
  if (!query) return text;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded-sm px-0.5" style={{ background: "var(--ds-gold-bg)", color: "var(--ds-gold-text)" }}>{text.slice(idx, idx + query.length)}</mark>
      {text.slice(idx + query.length)}
    </>
  );
}

export default function DealCard({ deal, isDragging, onDelete, onArchive, onMarkContacted, searchQuery = "", cardIndex = 0, hasOverdueAction = false, animateEntrance = false }: Props) {
  const {
    attributes, listeners, setNodeRef, transform, transition,
    isDragging: isSortableDragging,
  } = useSortable({ id: deal.id });

  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  // ── Swipe state ──────────────────────────────────────────────────────────
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const touchStartTime = useRef(0);
  const [swipeX, setSwipeX] = useState(0);
  const [swiping, setSwiping] = useState(false);

  function onTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    touchStartTime.current = Date.now();
  }

  function onTouchMove(e: React.TouchEvent) {
    if (isSortableDragging) return;
    const dx = e.touches[0].clientX - touchStartX.current;
    const dy = e.touches[0].clientY - touchStartY.current;
    if (!swiping && Math.abs(dx) < 8) return;
    if (!swiping && Math.abs(dy) > Math.abs(dx)) return; // vertical → let dnd handle
    setSwiping(true);
    // clamp to [-100, 100]
    setSwipeX(Math.max(-100, Math.min(100, dx)));
  }

  function onTouchEnd() {
    if (!swiping) return;
    const elapsed = Date.now() - touchStartTime.current;
    if (swipeX > 60 && elapsed < 500) {
      onArchive?.(deal.id);
    } else if (swipeX < -60 && elapsed < 500) {
      onMarkContacted?.(deal.id);
    }
    setSwipeX(0);
    setSwiping(false);
  }

  const days = daysInStage(deal.lastStageChange);
  const isStale = days >= 3 && deal.stage !== "turned_over";

  const cardStyle = {
    transform: CSS.Transform.toString(transform),
    transition: swiping ? undefined : transition,
    opacity: isSortableDragging ? 0.4 : 1,
  };

  const swipeStyle = swiping ? { transform: `translateX(${swipeX}px)`, transition: "none" } : {};

  const showArchiveHint = swipeX > 20;
  const showContactHint = swipeX < -20;

  return (
    <div className="relative">
      {/* Swipe action hints */}
      {showArchiveHint && (
        <div className="absolute inset-y-0 left-2 flex items-center">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-white text-xs font-semibold" style={{ background: "var(--ds-warning)" }}>
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
            Archive
          </div>
        </div>
      )}
      {showContactHint && (
        <div className="absolute inset-y-0 right-2 flex items-center">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-white text-xs font-semibold" style={{ background: "var(--ds-success)" }}>
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            Contacted
          </div>
        </div>
      )}

      <div
        ref={setNodeRef}
        style={{
          ...cardStyle,
          ...swipeStyle,
          background: "var(--ds-bg)",
          borderColor: isDragging ? "var(--ds-brand)" : isStale ? "var(--ds-warning-border)" : "var(--ds-border)",
          ...(animateEntrance ? { animationDelay: `${Math.min(cardIndex, 5) * 40}ms` } : {}),
        }}
        {...attributes}
        {...(swiping ? {} : listeners)}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        className={`deal-card rounded-2xl border p-3.5 cursor-grab active:cursor-grabbing select-none touch-none transition-[border-color,box-shadow,transform] duration-200 group pointer-fine:hover:shadow-[var(--shadow-md)] ${
          animateEntrance ? "deal-card-enter" : ""
        } ${
          isDragging ? "is-dragging shadow-xl rotate-1 scale-105" : ""
        }`}
      >
        <div className="flex items-start justify-between gap-1">
          <Link
            href={`/dashboard/deals/${deal.id}`}
            className="block flex-1 min-w-0"
            onClick={(e) => e.stopPropagation()}
            draggable={false}
          >
            <p
              className="font-bold text-sm leading-tight truncate transition-colors pointer-fine:hover:text-[var(--ds-brand)]"
              style={{ color: "var(--ds-text-heading)" }}
            >
              {highlight(deal.clientName, searchQuery)}
            </p>
          </Link>

          {/* Overdue action dot */}
          {hasOverdueAction && (
            <span
              className="shrink-0 w-2 h-2 rounded-full mt-1.5"
              style={{ background: "var(--ds-warning)" }}
              title="Action overdue"
            />
          )}

          {deal.contactId && (
            <Link
              href={`/dashboard/contacts/${deal.contactId}`}
              onClick={(e) => e.stopPropagation()}
              className="shrink-0 mt-1"
              aria-label="View contact"
              style={{ color: "var(--ds-text-subtle)" }}
            >
              <Icon name="contacts" size={12} />
            </Link>
          )}

          {/* Edit affordance — always faintly visible on touch (no hover to rely on),
              fades in on hover for mouse/trackpad. Decorative: the whole card is
              already a Link to the deal, this just signals that. */}
          <span
            className="shrink-0 mt-1 pointer-events-none pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 transition-opacity duration-150"
            style={{ color: "var(--ds-text-subtle)" }}
            aria-hidden="true"
          >
            <Icon name="edit" size={12} />
          </span>

          {/* 3-dot menu */}
          {(onDelete || onArchive) && (
            <div className="relative shrink-0 -mt-0.5 -mr-1">
              <button
                onClick={(e) => { e.stopPropagation(); setMenuOpen((v) => !v); }}
                onPointerDown={(e) => e.stopPropagation()}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded transition-colors pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 focus:opacity-100"
                style={{ color: "var(--ds-text-subtle)" }}
                aria-label="Deal options"
              >
                <Icon name="dots" size={14} />
              </button>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
                  <div
                    className="dropdown-menu absolute right-0 top-7 z-40 w-36 py-1 overflow-hidden"
                    style={{ background: "var(--ds-bg)", border: "1px solid var(--ds-border)", borderRadius: "var(--ds-radius-base)", boxShadow: "var(--shadow-lg)" }}
                  >
                    {onArchive && (
                      <button
                        onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onArchive(deal.id); }}
                        className="w-full flex items-center gap-2 px-3 py-2.5 text-xs transition-colors min-h-[44px] pointer-fine:hover:bg-[var(--ds-bg-medium)]"
                        style={{ color: "var(--ds-text-body)" }}
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="var(--ds-warning)" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                        </svg>
                        Archive
                      </button>
                    )}
                    {onDelete && (
                      <button
                        onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onDelete(deal.id); }}
                        className="w-full flex items-center gap-2 px-3 py-2.5 text-xs transition-colors min-h-[44px] pointer-fine:hover:bg-[var(--ds-danger-bg)]"
                        style={{ color: "var(--ds-danger-text)" }}
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        Delete
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {deal.property && (
          <p className="text-xs mt-1 truncate" style={{ color: "var(--ds-text-subtle)" }}>
            {highlight(deal.property, searchQuery)}
          </p>
        )}

        <div className="mt-2.5 flex items-center justify-between gap-2">
          {deal.developer ? (
            <span
              className="inline-block text-xs font-medium px-2 py-0.5 rounded-full truncate max-w-[110px]"
              style={{ background: "var(--ds-bg-medium)", color: "var(--ds-text-body)" }}
            >
              {highlight(deal.developer, searchQuery)}
            </span>
          ) : <span />}

          <span className="text-[11px] font-medium px-2 py-0.5 rounded-[6px] shrink-0" style={daysPillStyle(days, deal.stage)}>
            {days === 0 ? "Today" : days === 1 ? "1 day" : `${days}d`}
          </span>
        </div>
      </div>
    </div>
  );
}
