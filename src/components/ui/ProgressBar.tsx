import React from "react";

export interface ProgressBarProps {
  /** 0-100 */
  pct: number;
  /** Force the success color regardless of pct; defaults to pct === 100 */
  complete?: boolean;
}

export function ProgressBar({ pct, complete }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div style={{ height: "6px", background: "var(--ds-bg-medium)", borderRadius: "var(--ds-radius-full)", overflow: "hidden" }}>
      <div
        style={{
          height: "100%",
          width: `${clamped}%`,
          borderRadius: "var(--ds-radius-full)",
          background: (complete ?? clamped === 100) ? "var(--ds-success)" : "var(--ds-brand)",
          transition: "width var(--duration-drawer) var(--ease-out)",
        }}
      />
    </div>
  );
}
