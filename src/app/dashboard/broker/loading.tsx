import Skeleton from "@/components/ui/Skeleton";

export default function BrokerLoading() {
  return (
    <div className="min-h-screen pb-20" style={{ background: "var(--ds-bg-soft)" }}>
      <div className="px-4 py-4" style={{ background: "var(--ds-bg)", borderBottom: "1px solid var(--ds-border)" }}>
        <div className="max-w-2xl mx-auto">
          <Skeleton height={20} className="w-32 mb-1" />
          <Skeleton height={12} className="w-24" />
        </div>
      </div>
      <div className="max-w-2xl mx-auto px-4 py-5 space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} height={128} radius="lg" />
        ))}
      </div>
    </div>
  );
}
