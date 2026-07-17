import Card from "@/components/ui/Card";
import Skeleton from "@/components/ui/Skeleton";

export default function GCashAdminLoading() {
  return (
    <div className="min-h-screen" style={{ background: "var(--ds-bg-soft)" }}>
      <div className="px-5 pt-8 pb-5" style={{ background: "var(--ds-bg)", borderBottom: "1px solid var(--ds-border)" }}>
        <div className="max-w-2xl mx-auto">
          <Skeleton height={10} className="w-16 mb-2" />
          <Skeleton height={28} className="w-48 mb-2" />
          <Skeleton height={14} className="w-56" />
        </div>
      </div>
      <div className="max-w-2xl mx-auto px-4 py-5">
        <Card padding="md" radius="lg">
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} height={16} className="w-full" />
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
