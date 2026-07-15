import Card from "@/components/ui/Card";
import Skeleton from "@/components/ui/Skeleton";

export default function InventoryLoading() {
  return (
    <div className="min-h-screen" style={{ background: "var(--ds-bg-soft)" }}>
      <div className="sticky top-0 z-20 px-5 pt-8 pb-5" style={{ background: "var(--ds-bg)", borderBottom: "1px solid var(--ds-border)" }}>
        <div className="max-w-2xl mx-auto">
          <div className="flex items-end justify-between mb-4">
            <div>
              <Skeleton height={10} className="w-20 mb-2" />
              <Skeleton height={28} className="w-28" />
            </div>
            <Skeleton height={40} radius="lg" className="w-24" />
          </div>
          <Skeleton height={44} radius="base" className="mb-3" />
          <div className="flex gap-2 overflow-hidden">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} height={28} radius="full" className="w-20 shrink-0" />
            ))}
          </div>
        </div>
      </div>
      <div className="max-w-2xl mx-auto px-4 py-4 space-y-2.5">
        {[...Array(6)].map((_, i) => (
          <Card key={i} padding="md" radius="lg">
            <Skeleton height={10} className="w-24 mb-1.5" />
            <Skeleton height={16} className="w-48 mb-2" />
            <div className="flex gap-3">
              <Skeleton height={12} className="w-12" />
              <Skeleton height={12} className="w-16" />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
