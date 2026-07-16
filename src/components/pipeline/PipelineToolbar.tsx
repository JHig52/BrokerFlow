"use client";

import { useEffect, useState } from "react";
import type { StageId } from "@/types/deals";
import { STAGES } from "@/types/deals";
import SearchInput from "@/components/ui/SearchInput";
import FilterPill from "@/components/ui/FilterPill";

export type SortKey = "date_added" | "last_updated" | "value_desc" | "developer_az";
const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "date_added",   label: "Date added" },
  { value: "last_updated", label: "Last updated" },
  { value: "value_desc",   label: "Value ↓" },
  { value: "developer_az", label: "Developer A-Z" },
];

/**
 * One reflowing toolbar (Phase 3 §5.2, plan Task 5.2) replacing the four
 * duplicated desktop/mobile blocks that used to live inline in
 * PipelineBoard: search + sort share a row at every width; developer and
 * stage filter pills wrap onto their own horizontally-scrollable rows
 * below `lg`, inline (still scrollable if they overflow) at `lg`+.
 * Same filters, same endpoints, same numbers — only the markup is unified.
 */
export default function PipelineToolbar({
  searchQuery,
  onSearchChange,
  sortKey,
  onSortChange,
  developers,
  devFilter,
  onDevFilterChange,
  stageFilter,
  onStageFilterChange,
}: {
  searchQuery: string;
  onSearchChange: (v: string) => void;
  sortKey: SortKey;
  onSortChange: (v: SortKey) => void;
  developers: string[];
  devFilter: string;
  onDevFilterChange: (v: string) => void;
  stageFilter: StageId | "all";
  onStageFilterChange: (v: StageId | "all") => void;
}) {
  const [showSortMenu, setShowSortMenu] = useState(false);

  useEffect(() => {
    if (!showSortMenu) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape") setShowSortMenu(false); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showSortMenu]);

  return (
    <div className="flex flex-col lg:flex-row lg:items-center gap-2.5 lg:gap-3">
      {/* Search + sort — same row at every width */}
      <div className="flex items-center gap-2">
        <div className="w-full lg:w-64 shrink-0">
          <SearchInput value={searchQuery} onChange={onSearchChange} placeholder="Search client, developer, property…" ariaLabel="Search deals" />
        </div>

        <div className="relative shrink-0">
          <button
            onClick={() => setShowSortMenu((v) => !v)}
            className="flex items-center gap-1 text-xs font-medium rounded-full px-2.5 transition-colors"
            style={{ minHeight: "var(--touch-target-min)", border: "1px solid var(--ds-border)", color: "var(--ds-text-subtle)" }}
          >
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
            </svg>
            {SORT_OPTIONS.find((s) => s.value === sortKey)?.label}
          </button>
          {showSortMenu && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setShowSortMenu(false)} />
              <div
                className="dropdown-menu [--dropdown-origin:top_right] lg:[--dropdown-origin:top_left] absolute right-0 lg:right-auto lg:left-0 top-full mt-1.5 z-40 w-44 py-1 overflow-hidden"
                style={{ background: "var(--ds-bg)", border: "1px solid var(--ds-border)", borderRadius: "var(--ds-radius-base)", boxShadow: "var(--shadow-lg)" }}
              >
                {SORT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => { onSortChange(opt.value); setShowSortMenu(false); }}
                    className={`w-full text-left px-3 py-2 text-xs transition-colors ${
                      sortKey === opt.value ? "" : "pointer-fine:hover:bg-[var(--ds-bg-medium)]"
                    }`}
                    style={sortKey === opt.value ? { color: "var(--ds-brand)", fontWeight: 600, background: "var(--ds-brand-softer)" } : { color: "var(--ds-text-body)" }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Developer filter pills */}
      {developers.length > 0 && (
        <>
          <div className="hidden lg:block w-px h-4 shrink-0" style={{ background: "var(--ds-border)" }} />
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0 lg:max-w-[260px]">
            <FilterPill active={devFilter === "all"} onClick={() => onDevFilterChange("all")}>All Devs</FilterPill>
            {developers.map((dev) => (
              <FilterPill key={dev} active={devFilter === dev} onClick={() => onDevFilterChange(devFilter === dev ? "all" : dev)}>
                {dev}
              </FilterPill>
            ))}
          </div>
        </>
      )}

      {/* Stage filter pills */}
      <div className="hidden lg:block w-px h-4 shrink-0" style={{ background: "var(--ds-border)" }} />
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar lg:flex-1">
        <FilterPill active={stageFilter === "all"} onClick={() => onStageFilterChange("all")}>All Stages</FilterPill>
        {STAGES.map((s) => (
          <FilterPill key={s.id} active={stageFilter === s.id} onClick={() => onStageFilterChange(stageFilter === s.id ? "all" : s.id)}>
            {s.label}
          </FilterPill>
        ))}
      </div>
    </div>
  );
}
