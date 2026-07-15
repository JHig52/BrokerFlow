import React from "react";

/**
 * The four canonical pipeline metrics (Phase 3 §5.2/§8) — Active · Pipeline
 * value · Follow-up · Closed. One JSX source reflows instead of the
 * desktop-inline vs. mobile-strip duplication it replaces (Slice 5, Task 5.2):
 * inline row with dividers at `lg`+, horizontally-scrollable strip below it.
 * The number is the loudest element (`--text-metric`, `tabular-nums`); each
 * metric dims to a neutral tone at zero and lights up in its tone once it's
 * non-zero, exactly as the two blocks it replaces already did.
 */

interface Metric {
  value: number | string;
  label: string;
  /** Token color applied when the raw numeric value is > 0 (ignored for string values, which are always "lit"). */
  tone: string;
}

export default function SummaryStrip({
  active,
  pipelineValue,
  followUp,
  closed,
}: {
  active: number;
  /** Pre-formatted ₱ string (e.g. `formatPHP(totalValue)`) — this component never touches money math. */
  pipelineValue: string;
  followUp: number;
  closed: number;
}) {
  const metrics: Metric[] = [
    { value: active,        label: "Active",    tone: "var(--ds-brand)" },
    { value: pipelineValue, label: "Pipeline",   tone: "var(--ds-brand)" },
    { value: followUp,      label: "Follow-up",  tone: "var(--ds-warning)" },
    { value: closed,        label: "Closed",     tone: "var(--ds-success)" },
  ];

  return (
    <div
      className="flex items-center gap-4 lg:gap-5 overflow-x-auto no-scrollbar"
      style={{ borderBottom: "1px solid var(--ds-border)" }}
    >
      {metrics.map((m, i) => {
        const lit = typeof m.value === "string" ? m.value !== "₱0" : m.value > 0;
        return (
          <React.Fragment key={m.label}>
            {i > 0 && <div className="w-px h-8 shrink-0" style={{ background: "var(--ds-border)" }} />}
            <div className="shrink-0 text-center py-2">
              <p
                className="tnums leading-none"
                style={{ font: "var(--text-metric)", color: lit ? m.tone : "var(--ds-text-subtle)" }}
              >
                {m.value}
              </p>
              <p className="mt-0.5" style={{ font: "var(--text-caption)", color: "var(--ds-text-subtle)" }}>
                {m.label}
              </p>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
}
