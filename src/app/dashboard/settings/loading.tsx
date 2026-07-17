import Card from "@/components/ui/Card";
import Skeleton from "@/components/ui/Skeleton";

export default function SettingsLoading() {
  return (
    <div className="min-h-screen" style={{ background: "var(--ds-bg-soft)" }}>
      <div className="px-5 pt-8 pb-5 sticky top-0 z-10" style={{ background: "var(--ds-bg)", borderBottom: "1px solid var(--ds-border)" }}>
        <div className="max-w-2xl mx-auto">
          <Skeleton height={10} className="w-20 mb-2" />
          <Skeleton height={28} className="w-24" />
        </div>
      </div>
      <div className="max-w-2xl mx-auto px-4 py-5 space-y-3">
        {[...Array(3)].map((_, i) => (
          <Card key={i} padding="md" radius="lg">
            <Skeleton height={10} className="w-20 mb-4" />
            <div className="space-y-3">
              {[...Array(2)].map((_, j) => (
                <Skeleton key={j} height={16} className="w-3/4" />
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
