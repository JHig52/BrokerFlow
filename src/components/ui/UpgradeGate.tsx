import Link from "next/link";

interface Props {
  feature: string;
  description?: string;
  /** Which plan to direct to — defaults to solo_monthly */
  plan?: string;
}

/**
 * Inline locked-feature row.
 * Matches the settings nav-row style — icon left, text, upgrade pill right.
 */
export default function UpgradeGate({
  feature,
  description = "Available on Solo plan and above.",
  plan = "solo_monthly",
}: Props) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: "var(--ds-bg-soft)" }}>
          <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} style={{ color: "var(--ds-text-subtle)" }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
          </svg>
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold" style={{ color: "var(--ds-text-heading)" }}>{feature}</p>
          <p className="text-xs mt-0.5 leading-snug line-clamp-2" style={{ color: "var(--ds-text-subtle)" }}>{description}</p>
        </div>
      </div>
      <Link
        href={`/checkout?plan=${plan}`}
        className="shrink-0 text-xs font-bold px-3 py-1.5 rounded-full transition-colors whitespace-nowrap active:scale-95"
        style={{ color: "var(--ds-brand)", border: "1px solid var(--ds-brand-medium)" }}
      >
        Upgrade →
      </Link>
    </div>
  );
}
