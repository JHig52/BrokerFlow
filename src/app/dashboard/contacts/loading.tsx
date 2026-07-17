import PageHeader from "@/components/ui/PageHeader";
import Skeleton from "@/components/ui/Skeleton";

// F-07: route-level loading state for Contacts (previously missing).
export default function ContactsLoading() {
  return (
    <div className="min-h-screen pb-24" style={{ background: "var(--ds-bg-soft)" }}>
      <PageHeader title="Contacts" />
      <div className="max-w-2xl mx-auto px-4 py-4 space-y-3">
        <Skeleton height={44} radius="base" />
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} height={80} radius="lg" />
          ))}
        </div>
      </div>
    </div>
  );
}
