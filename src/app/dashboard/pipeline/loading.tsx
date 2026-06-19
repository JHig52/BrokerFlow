const SKELETON_COLUMNS = [
  { label: "New Lead",             cards: 3 },
  { label: "Site Visit Scheduled", cards: 2 },
  { label: "Site Visit Done",      cards: 3 },
];

export default function PipelineLoading() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* ── Header skeleton — matches the real Pipeline header ── */}
      <div className="bg-white border-b border-gray-100 px-4 lg:px-8 pt-8 lg:pt-6 pb-3 lg:pb-4">
        <div className="flex items-end lg:items-start justify-between gap-4">
          <div>
            {/* Title */}
            <div className="h-6 w-32 bg-gray-200 rounded animate-pulse" />
            {/* "X deals" */}
            <div className="h-3 w-20 bg-gray-100 rounded animate-pulse mt-2" />
          </div>
          <div className="flex items-center gap-2 pb-0.5 shrink-0">
            {/* Archived button */}
            <div className="h-7 w-20 bg-gray-100 rounded-full animate-pulse" />
            {/* + Add Deal button */}
            <div className="h-7 w-24 bg-gray-200 rounded-full animate-pulse" />
          </div>
        </div>
      </div>

      {/* ── Filter bar skeleton ── */}
      <div className="bg-white border-b border-gray-100 px-4 lg:px-8 py-2.5 flex items-center gap-2">
        <div className="h-7 flex-1 max-w-xs bg-gray-100 rounded-full animate-pulse" />
        <div className="h-7 w-20 bg-gray-100 rounded-full animate-pulse" />
        <div className="h-7 w-16 bg-gray-100 rounded-full animate-pulse" />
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
                <span className="w-2.5 h-2.5 rounded-full shrink-0 bg-gray-300" />
                <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide truncate">{col.label}</h3>
                <span className="ml-auto w-5 h-4 bg-gray-100 rounded-full animate-pulse" />
              </div>
              <div className="flex-1 flex flex-col gap-2.5 rounded-2xl p-2.5 min-h-[120px] bg-gray-100/60">
                {Array.from({ length: col.cards }).map((_, i) => (
                  <div key={i} className="bg-white rounded-xl border border-gray-200 p-3.5 shadow-sm animate-pulse">
                    <div className="h-4 w-3/4 bg-gray-200 rounded" />
                    <div className="h-3 w-1/2 bg-gray-100 rounded mt-2" />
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
