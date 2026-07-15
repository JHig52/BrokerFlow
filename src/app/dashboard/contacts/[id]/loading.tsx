import Card from "@/components/ui/Card";
import Skeleton from "@/components/ui/Skeleton";

export default function ContactDetailLoading() {
  return (
    <div className="min-h-screen pb-24" style={{ background: "var(--ds-bg-soft)" }}>
      <header className="px-5 pt-6 pb-5 sticky top-0 z-10" style={{ background: "var(--ds-bg)", borderBottom: "1px solid var(--ds-border)" }}>
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <Skeleton height={36} radius="full" className="w-9 shrink-0" />
          <div className="flex-1 space-y-1.5">
            <Skeleton height={16} className="w-40" />
            <Skeleton height={10} className="w-16" />
          </div>
        </div>
      </header>
      <div className="max-w-2xl mx-auto px-4 py-5 space-y-3">
        <div className="grid grid-cols-3 gap-2">
          <Skeleton height={72} radius="lg" />
          <Skeleton height={72} radius="lg" />
          <Skeleton height={72} radius="lg" />
        </div>
        <Card padding="md" radius="lg">
          <Skeleton height={100} />
        </Card>
        <Card padding="md" radius="lg">
          <Skeleton height={120} />
        </Card>
      </div>
    </div>
  );
}
