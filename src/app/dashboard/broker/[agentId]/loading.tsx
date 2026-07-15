import Card from "@/components/ui/Card";
import Skeleton from "@/components/ui/Skeleton";

export default function BrokerAgentLoading() {
  return (
    <div className="min-h-screen" style={{ background: "var(--ds-bg-soft)" }}>
      <div className="px-4 py-4" style={{ background: "var(--ds-bg)", borderBottom: "1px solid var(--ds-border)" }}>
        <div className="max-w-2xl mx-auto">
          <Skeleton height={10} className="w-24 mb-1" />
          <Skeleton height={24} className="w-40" />
        </div>
      </div>
      <div className="max-w-2xl mx-auto px-4 py-5 space-y-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} padding="sm" radius="base">
              <Skeleton height={40} />
            </Card>
          ))}
        </div>
        <Card padding="md" radius="base">
          <Skeleton height={120} />
        </Card>
      </div>
    </div>
  );
}
