"use client";

import React from "react";

/**
 * The shared in-screen tab bar (Deal detail: Overview / Docs / Commission /
 * Activity). Controlled component; it never owns or reorders the tab set.
 */
export default function TabBar<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: T; label: string }[];
  active: T;
  onChange: (id: T) => void;
}) {
  return (
    <div
      role="tablist"
      className="flex gap-1 overflow-x-auto no-scrollbar"
      style={{ borderBottom: "1px solid var(--ds-border)" }}
    >
      {tabs.map((t) => {
        const isActive = t.id === active;
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(t.id)}
            className="relative shrink-0 px-4 text-sm transition-colors cursor-pointer"
            style={{
              minHeight: "var(--touch-target-min)",
              color: isActive ? "var(--ds-brand)" : "var(--ds-text-body)",
              fontWeight: isActive ? 700 : 500,
            }}
          >
            {t.label}
            {isActive && (
              <span
                className="absolute bottom-0 left-2 right-2 h-[2px] rounded-t-full"
                style={{ background: "var(--ds-brand)" }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
