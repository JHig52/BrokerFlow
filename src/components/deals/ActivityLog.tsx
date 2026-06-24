import type { ActivityEntry } from "@/types/deal-detail";

interface Props {
  entries: ActivityEntry[];
  notes?: string;
}

const TYPE_CONFIG: Record<ActivityEntry["type"], { icon: string; color: string }> = {
  stage_change: { icon: "→", color: "bg-[var(--ds-brand-soft)] text-[var(--ds-brand)]" },
  note:         { icon: "✎", color: "bg-yellow-100 text-yellow-700" },
  doc_received: { icon: "✓", color: "bg-green-100 text-green-700" },
  call:         { icon: "☎", color: "bg-violet-100 text-violet-600" },
  site_visit:   { icon: "🏠", color: "bg-orange-100 text-orange-700" },
  payment:      { icon: "₱", color: "bg-emerald-100 text-emerald-700" },
};

function relativeTime(iso: string) {
  const diff  = Date.now() - new Date(iso).getTime();
  const mins  = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days  = Math.floor(diff / 86400000);
  if (mins < 1)   return "Just now";
  if (mins < 60)  return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7)   return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric" });
}

export default function ActivityLog({ entries, notes }: Props) {
  const sorted = [...entries].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  return (
    <div className="space-y-4">
      {/* Agent notes (static, from deal record) */}
      {notes && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-4">
          <p className="text-xs font-semibold text-yellow-700 mb-1.5">Agent Notes</p>
          <p className="text-sm text-yellow-900 leading-relaxed whitespace-pre-line">{notes}</p>
        </div>
      )}

      {/* Activity list */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">Activity Log</h2>

        {sorted.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">No activity yet</p>
        ) : (
          <div className="relative">
            {/* Vertical timeline line */}
            <div className="absolute left-4 top-4 bottom-4 w-px bg-gray-100" />

            <ul className="space-y-4">
              {sorted.map((entry) => {
                const cfg = TYPE_CONFIG[entry.type] ?? TYPE_CONFIG.note;
                return (
                  <li key={entry.id} className="flex gap-3 relative">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 z-10 ${cfg.color}`}>
                      {cfg.icon}
                    </div>
                    <div className="flex-1 min-w-0 pt-1">
                      <p className="text-sm text-gray-700 leading-snug">{entry.text}</p>
                      <div className="flex items-center gap-1.5 mt-1">
                        {entry.by && (
                          <span className="text-xs text-gray-400">{entry.by}</span>
                        )}
                        <span className="text-gray-200">·</span>
                        <span className="text-xs text-gray-400">{relativeTime(entry.at)}</span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
