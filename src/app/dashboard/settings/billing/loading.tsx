import Card from "@/components/ui/Card";
import Skeleton from "@/components/ui/Skeleton";

export default function BillingLoading() {
  return (
    <div className="min-h-screen" style={{ background: "var(--ds-bg-soft)" }}>
      <div className="sticky top-0 z-20" style={{ background: "var(--ds-bg)", borderBottom: "1px solid var(--ds-border)" }}>
        <div className="max-w-3xl mx-auto px-4 pt-4 pb-4">
          <div className="flex items-center gap-3">
            <Skeleton height={20} radius="full" className="w-5" />
            <div>
              <Skeleton height={20} className="w-16 mb-1" />
              <Skeleton height={12} className="w-40" />
            </div>
          </div>
        </div>
      </div>
      <div className="max-w-3xl mx-auto px-4 py-5 space-y-4">
        <Card padding="md" radius="lg">
          <Skeleton height={10} className="w-24 mb-2" />
          <Skeleton height={24} className="w-40 mb-2" />
          <Skeleton height={14} className="w-56" />
        </Card>
        <Card padding="md" radius="lg">
          <Skeleton height={16} className="w-48 mb-2" />
          <Skeleton height={12} className="w-64" />
        </Card>
      </div>
    </div>
  );
}
