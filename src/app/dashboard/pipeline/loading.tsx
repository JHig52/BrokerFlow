const SKELETON_COLUMNS = [
  { label: "New Lead",             cards: 3 },
  { label: "Site Visit Scheduled", cards: 2 },
  { label: "Site Visit Done",      cards: 3 },
];

export default function PipelineLoading() {
  return (
    <div className="min-h-screen" style={{ background: "var(--ds-bg-soft)" }}>
      {/* ── Header skeleton — matches the real Pipeline header ── */}
      <div className="px-4 lg:px-8 pt-8 lg:pt-6 pb-3 lg:pb-4" style={{ background: "var(--ds-bg)", borderBottom: "1px solid var(--ds-border)" }}>
        <div className="flex items-end lg:items-start justify-between gap-4">
          <div>
            {/* Title */}
            <div className="h-6 w-32 rounded animate-pulse" style={{ background: "var(--ds-bg-medium)" }} />
            {/* "X deals" */}
            <div className="h-3 w-20 rounded animate-pulse mt-2" style={{ background: "var(--ds-bg-soft)" }} />
          </div>
          <div className="flex items-center gap-2 pb-0.5 shrink-0">
            {/* Archived button */}
            <div className="h-7 w-20 rounded-full animate-pulse" style={{ background: "var(--ds-bg-soft)" }} />
            {/* + Add Deal button */}
            <div className="h-7 w-24 rounded-full animate-pulse" style={{ background: "var(--ds-bg-medium)" }} />
          </div>
        </div>
      </div>

      {/* ── Filter bar skeleton ── */}
      <div className="px-4 lg:px-8 py-2.5 flex items-center gap-2" style={{ background: "var(--ds-bg)", borderBottom: "1px solid var(--ds-border)" }}>
        <div className="h-7 flex-1 max-w-xs rounded-full animate-pulse" style={{ background: "var(--ds-bg-soft)" }} />
        <div className="h-7 w-20 rounded-full animate-pulse" style={{ background: "var(--ds-bg-soft)" }} />
        <div className="h-7 w-16 rounded-full animate-pulse" style={{ background: "var(--ds-bg-soft)" }} />
      </div>

      {/* ── Board skeleton — 3 placeholder columns ── */}
      <div className="p-5 lg:px-6">
        <div className="flex gap-4 overflow-x-auto pb-6 px-1">
          {SKELETON_COLUMNS.map((col) => (
            <div
              key={col.label}
              className="flex flex-col min-w-[260px] max-w-[260px] shrink-0 lg:flex-1 lg:min-w-[150px] lg:max-w-none"
            >
              <div className="flex items-center gap-2 mb-3 px-1">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: "var(--ds-border-medium)" }} />
                <h3 className="uppercase truncate" style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--tracking-widest)", color: "var(--ds-text-subtle)" }}>{col.label}</h3>
                <span className="ml-auto w-5 h-4 rounded-full animate-pulse" style={{ background: "var(--ds-bg-soft)" }} />
              </div>
              <div className="flex-1 flex flex-col gap-2.5 rounded-2xl p-2.5 min-h-[120px]" style={{ background: "var(--ds-bg-soft)" }}>
                {Array.from({ length: col.cards }).map((_, i) => (
                  <div key={i} className="rounded-xl p-3.5 animate-pulse" style={{ background: "var(--ds-bg)", border: "1px solid var(--ds-border)" }}>
                    <div className="h-4 w-3/4 rounded" style={{ background: "var(--ds-bg-medium)" }} />
                    <div className="h-3 w-1/2 rounded mt-2" style={{ background: "var(--ds-bg-soft)" }} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
