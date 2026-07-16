import Skeleton from "@/components/ui/Skeleton";

export default function DealDetailLoading() {
  return (
    <div className="min-h-screen pb-24" style={{ background: "var(--ds-bg-soft)" }}>
      {/* Header */}
      <div className="px-4 pt-8 pb-4 sticky top-0 z-10" style={{ background: "var(--ds-bg)", borderBottom: "1px solid var(--ds-border)" }}>
        <Skeleton height={16} className="w-10 mb-3" />
        <Skeleton height={24} className="w-48 mb-1.5" />
        <Skeleton height={16} className="w-32" />
      </div>

      <div className="max-w-2xl mx-auto px-4 py-4 space-y-3">
        {/* Stage card */}
        <div className="rounded-2xl border p-5" style={{ background: "var(--ds-bg)", borderColor: "var(--ds-border)" }}>
          <Skeleton height={12} className="w-16 mb-3" />
          <div className="flex gap-2 flex-wrap">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} height={32} radius="base" className="w-24" />
            ))}
          </div>
        </div>

        {/* Info card */}
        <div className="rounded-2xl border p-5 space-y-4" style={{ background: "var(--ds-bg)", borderColor: "var(--ds-border)" }}>
          {[...Array(4)].map((_, i) => (
            <div key={i}>
              <Skeleton height={10} className="w-20 mb-1.5" />
              <Skeleton height={16} className="w-40" />
            </div>
          ))}
        </div>

        {/* Docs card */}
        <div className="rounded-2xl border p-5" style={{ background: "var(--ds-bg)", borderColor: "var(--ds-border)" }}>
          <Skeleton height={12} className="w-28 mb-4" />
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex gap-3 items-center">
                <Skeleton height={20} className="w-5" />
                <Skeleton height={12} className="flex-1" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
