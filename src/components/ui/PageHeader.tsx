import React from "react";

/**
 * The shared screen header (Phase 3 §5.4) — replaces the ad hoc
 * `bg-white border-b px-5 pt-8 pb-5` + eyebrow + title pattern previously
 * copy-pasted across Contacts / Team / Settings / Inventory.
 */
export default function PageHeader({
  eyebrow = "BrokerFlow",
  title,
  action,
  children,
  sticky = true,
}: {
  eyebrow?: string;
  title: string;
  /** Right-aligned action slot (e.g. an inline "+ Add" button on desktop). */
  action?: React.ReactNode;
  /** Optional meta/metric row rendered below the title. */
  children?: React.ReactNode;
  sticky?: boolean;
}) {
  return (
    <header
      className={`px-5 pt-8 pb-5 ${sticky ? "sticky top-0 z-10" : ""}`}
      style={{ background: "var(--ds-bg)", borderBottom: "1px solid var(--ds-border)" }}
    >
      <div className="max-w-2xl mx-auto">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p
              className="uppercase mb-1"
              style={{
                font: "var(--text-eyebrow)",
                letterSpacing: "var(--tracking-widest)",
                color: "var(--ds-text-subtle)",
              }}
            >
              {eyebrow}
            </p>
            <h1
              className="leading-none truncate"
              style={{
                font: "var(--text-h1)",
                letterSpacing: "var(--tracking-tight)",
                color: "var(--ds-text-heading)",
              }}
            >
              {title}
            </h1>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
        {children}
      </div>
    </header>
  );
}
