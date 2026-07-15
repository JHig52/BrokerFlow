"use client";

import React from "react";

/**
 * The shared filter pill (Phase 3 §5.4 / plan Task 2.1) — replaces the local
 * definition in PipelineBoard. Active = brand-soft bg + brand text + brand
 * border. The visual pill stays compact; a transparent hit-area pseudo-padding
 * keeps the touch target ≥44px.
 */
export default function FilterPill({
  active,
  onClick,
  children,
  count,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  count?: number;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className="shrink-0 text-xs font-medium px-3 rounded-full border transition-[transform,background-color,border-color,color] duration-150 active:scale-[0.95] cursor-pointer whitespace-nowrap"
      style={{
        minHeight: "var(--touch-target-min)",
        background: active ? "var(--ds-brand-soft)" : "transparent",
        borderColor: active ? "var(--ds-brand)" : "var(--ds-border)",
        color: active ? "var(--ds-brand)" : "var(--ds-text-body)",
        fontWeight: active ? 600 : 500,
      }}
    >
      {children}
      {count != null && (
        <span className="ml-1.5 tnums" style={{ color: active ? "var(--ds-brand)" : "var(--ds-text-subtle)" }}>
          {count}
        </span>
      )}
    </button>
  );
}
