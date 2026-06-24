"use client";

import { useRef, useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Link from "next/link";
import type { Deal } from "@/types/deals";

interface Props {
  deal: Deal;
  isDragging?: boolean;
  onDelete?: (id: string) => void;
  onArchive?: (id: string) => void;
  onMarkContacted?: (id: string) => void;
  searchQuery?: string;
  cardIndex?: number;
  hasOverdueAction?: boolean;
}

function daysPillClass(days: number, stage: string): string {
  if (stage === "turned_over") return "bg-gray-100 text-gray-400";
  if (days < 7)  return "bg-green-50 text-green-700";
  if (days < 14) return "bg-amber-50 text-amber-700";
  return "bg-red-50 text-red-700";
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
      <mark className="bg-yellow-200 text-yellow-900 rounded-sm px-0.5">{text.slice(idx, idx + query.length)}</mark>
      {text.slice(idx + query.length)}
    </>
  );
}

export default function DealCard({ deal, isDragging, onDelete, onArchive, onMarkContacted, searchQuery = "", cardIndex = 0, hasOverdueAction = false }: Props) {
  const {
    attributes, listeners, setNodeRef, transform, transition,
    isDragging: isSortableDragging,
  } = useSortable({ id: deal.id });

  const [menuOpen, setMenuOpen] = useState(false);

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
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 rounded-xl text-white text-xs font-semibold">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
            Archive
          </div>
        </div>
      )}
      {showContactHint && (
        <div className="absolute inset-y-0 right-2 flex items-center">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-green-500 rounded-xl text-white text-xs font-semibold">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            Contacted
          </div>
        </div>
      )}

      <div
        ref={setNodeRef}
        style={{ ...cardStyle, ...swipeStyle }}
        {...attributes}
        {...(swiping ? {} : listeners)}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        className={`deal-card bg-white rounded-2xl border p-3.5 cursor-grab active:cursor-grabbing select-none touch-none transition-[border-color,box-shadow,transform] duration-200 group ${
          isDragging
            ? "is-dragging shadow-xl rotate-1 scale-105 border-[var(--ds-brand)]"
            : isStale
            ? "border-amber-200"
            : "border-gray-100"
        }`}
      >
        <div className="flex items-start justify-between gap-1">
          <Link
            href={`/dashboard/deals/${deal.id}`}
            className="block flex-1 min-w-0"
            onClick={(e) => e.stopPropagation()}
            draggable={false}
          >
            <p className="font-bold text-sm leading-tight truncate transition-colors" style={{ color: "var(--ds-text-heading)" }}
               onMouseEnter={(e) => { const p = (e.target as HTMLElement); p.style.color = "var(--ds-brand)"; }}
               onMouseLeave={(e) => { const p = (e.target as HTMLElement); p.style.color = "var(--ds-text-heading)"; }}
            >
              {highlight(deal.clientName, searchQuery)}
            </p>
          </Link>

          {/* Overdue action dot */}
          {hasOverdueAction && (
            <span
              className="shrink-0 w-2 h-2 rounded-full bg-orange-400 mt-1.5"
              title="Action overdue"
            />
          )}

          {/* 3-dot menu */}
          {(onDelete || onArchive) && (
            <div className="relative shrink-0 -mt-0.5 -mr-1">
              <button
                onClick={(e) => { e.stopPropagation(); setMenuOpen((v) => !v); }}
                onPointerDown={(e) => e.stopPropagation()}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded text-gray-400 hover:text-gray-600 hover:bg-gray-100 active:bg-gray-100 transition-colors md:opacity-0 md:group-hover:opacity-100 focus:opacity-100"
                aria-label="Deal options"
              >
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                </svg>
              </button>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 top-7 z-40 w-36 bg-white rounded-xl shadow-lg border border-gray-100 py-1 overflow-hidden">
                    {onArchive && (
                      <button
                        onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onArchive(deal.id); }}
                        className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-gray-700 hover:bg-gray-50 transition-colors min-h-[44px]"
                      >
                        <svg className="w-3.5 h-3.5 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                        </svg>
                        Archive
                      </button>
                    )}
                    {onDelete && (
                      <button
                        onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onDelete(deal.id); }}
                        className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-red-600 hover:bg-red-50 transition-colors min-h-[44px]"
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
          <p className="text-xs text-gray-500 mt-1 truncate">
            {highlight(deal.property, searchQuery)}
          </p>
        )}

        <div className="mt-2.5 flex items-center justify-between gap-2">
          {deal.developer ? (
            <span className="inline-block bg-gray-100 text-gray-600 text-xs font-medium px-2 py-0.5 rounded-full truncate max-w-[110px]">
              {highlight(deal.developer, searchQuery)}
            </span>
          ) : <span />}

          <span className={`text-[11px] font-medium px-2 py-0.5 rounded-[6px] shrink-0 ${daysPillClass(days, deal.stage)}`}>
            {days === 0 ? "Today" : days === 1 ? "1 day" : `${days}d`}
          </span>
        </div>
      </div>
    </div>
  );
}
