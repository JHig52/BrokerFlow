import { notFound } from "next/navigation";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";
import Card from "@/components/ui/Card";
import StageDot from "@/components/ui/StageDot";
import ContactActivityTimeline from "@/components/contacts/ContactActivityTimeline";
import type { StageId } from "@/types/deals";

function phpFmt(centavos?: number) {
  if (!centavos) return "—";
  return "₱" + (centavos / 100).toLocaleString("en-PH", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function daysAgo(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days === 0) return "today";
  if (days === 1) return "1 day ago";
  return `${days} days ago`;
}

function initials(name: string) {
  return name.split(" ").slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
}

export default async function ContactDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await resolveUserId();
  if (!userId) notFound();

  const admin = await createAdminClient();
  const { data: contact } = await admin
    .from("contacts")
    .select(`
      *,
      deals(id, stage, developer, project, unit_type, unit_price, last_stage_change, updated_at, deleted_at, archived_at)
    `)
    .eq("id", id)
    .eq("user_id", userId)
    .single();

  if (!contact) notFound();

  const activeDeals   = (contact.deals ?? []).filter((d: { deleted_at: string | null }) => !d.deleted_at);
  const turnedOver    = activeDeals.filter((d: { stage: string }) => d.stage === "turned_over");
  const inProgress    = activeDeals.filter((d: { stage: string }) => d.stage !== "turned_over");

  const totalCommission = turnedOver.reduce((sum: number, d: { unit_price?: number }) => sum + (d.unit_price ?? 0), 0);

  const infoRows = [
    { label: "Phone",      value: contact.phone },
    { label: "Alt Phone",  value: contact.alt_phone },
    { label: "Email",      value: contact.email },
    { label: "Occupation", value: contact.occupation },
    { label: "Address",    value: contact.address },
  ].filter((r) => r.value);

  return (
    <div className="min-h-screen pb-24" style={{ background: "var(--ds-bg-soft)" }}>
      {/* Header */}
      <header
        className="px-5 pt-6 pb-5 sticky top-0 z-10"
        style={{ background: "var(--ds-bg)", borderBottom: "1px solid var(--ds-border)" }}
      >
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <Link
            href="/dashboard/contacts"
            className="transition-all active:scale-95"
            style={{ color: "var(--ds-text-subtle)" }}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
          </Link>
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
            style={{ background: "var(--ds-brand-soft)" }}
          >
            <span className="text-sm font-bold" style={{ color: "var(--ds-brand)" }}>{initials(contact.full_name)}</span>
          </div>
          <div>
            <h1
              className="leading-none truncate"
              style={{ font: "var(--text-h1)", letterSpacing: "var(--tracking-tight)", color: "var(--ds-text-heading)" }}
            >
              {contact.full_name}
            </h1>
            <p className="text-xs mt-0.5" style={{ color: "var(--ds-text-subtle)" }}>
              {activeDeals.length} deal{activeDeals.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-5 space-y-3">
        {/* Stats row */}
        <div className="grid grid-cols-3 gap-2">
          <Card padding="md" radius="lg" className="text-center">
            <p className="text-2xl font-extrabold" style={{ color: "var(--ds-text-heading)" }}>{inProgress.length}</p>
            <p className="text-xs mt-0.5" style={{ color: "var(--ds-text-subtle)" }}>Active</p>
          </Card>
          <Card padding="md" radius="lg" className="text-center">
            <p className="text-2xl font-extrabold" style={{ color: "var(--ds-success)" }}>{turnedOver.length}</p>
            <p className="text-xs mt-0.5" style={{ color: "var(--ds-text-subtle)" }}>Closed</p>
          </Card>
          <Card padding="md" radius="lg" className="text-center">
            <p className="text-lg font-extrabold leading-tight" style={{ color: "var(--ds-brand)" }}>{phpFmt(totalCommission)}</p>
            <p className="text-xs mt-0.5" style={{ color: "var(--ds-text-subtle)" }}>Unit value</p>
          </Card>
        </div>

        {/* Contact info */}
        {infoRows.length > 0 && (
          <Card padding="md" radius="lg">
            <p className="uppercase mb-3" style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--tracking-widest)", color: "var(--ds-text-subtle)" }}>Contact Info</p>
            <div className="space-y-3">
              {infoRows.map((r) => (
                <div key={r.label} className="flex gap-3">
                  <span className="text-xs w-24 shrink-0 pt-0.5" style={{ color: "var(--ds-text-subtle)" }}>{r.label}</span>
                  <span className="text-sm" style={{ color: "var(--ds-text-body)" }}>{r.value}</span>
                </div>
              ))}
              {contact.notes && (
                <div className="flex gap-3">
                  <span className="text-xs w-24 shrink-0 pt-0.5" style={{ color: "var(--ds-text-subtle)" }}>Notes</span>
                  <span className="text-sm whitespace-pre-line" style={{ color: "var(--ds-text-body)" }}>{contact.notes}</span>
                </div>
              )}
            </div>
          </Card>
        )}

        {/* Active deals */}
        {inProgress.length > 0 && (
          <Card padding="md" radius="lg">
            <p className="uppercase mb-3" style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--tracking-widest)", color: "var(--ds-text-subtle)" }}>Active Deals</p>
            <ul className="space-y-3">
              {inProgress.map((deal: { id: string; stage: string; developer?: string; project?: string; unit_type?: string; unit_price?: number; last_stage_change: string }) => (
                <li key={deal.id}>
                  <Link
                    href={`/dashboard/deals/${deal.id}`}
                    className="flex items-center gap-3 rounded-xl -mx-2 px-2 py-2 transition-colors active:scale-[0.99] pointer-fine:hover:bg-[var(--ds-bg-medium)]"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate" style={{ color: "var(--ds-text-heading)" }}>
                        {deal.developer ?? "—"} · {deal.project ?? "—"}
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: "var(--ds-text-subtle)" }}>
                        {deal.unit_type ?? ""} · {phpFmt(deal.unit_price)} · {daysAgo(deal.last_stage_change)}
                      </p>
                    </div>
                    <StageDot stage={deal.stage as StageId} />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {/* Turned over deals */}
        {turnedOver.length > 0 && (
          <Card padding="md" radius="lg">
            <p className="uppercase mb-3" style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--tracking-widest)", color: "var(--ds-text-subtle)" }}>Closed Deals</p>
            <ul className="space-y-3">
              {turnedOver.map((deal: { id: string; stage: string; developer?: string; project?: string; unit_price?: number; updated_at: string }) => (
                <li key={deal.id}>
                  <Link
                    href={`/dashboard/deals/${deal.id}`}
                    className="flex items-center gap-3 rounded-xl -mx-2 px-2 py-2 transition-colors active:scale-[0.99] pointer-fine:hover:bg-[var(--ds-bg-medium)]"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate" style={{ color: "var(--ds-text-body)" }}>
                        {deal.developer ?? "—"} · {deal.project ?? "—"}
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: "var(--ds-text-subtle)" }}>{phpFmt(deal.unit_price)}</p>
                    </div>
                    <StageDot stage="turned_over" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {/* No deals yet */}
        {activeDeals.length === 0 && (
          <Card padding="md" radius="lg" className="text-center">
            <p className="text-sm" style={{ color: "var(--ds-text-subtle)" }}>No deals yet for this contact.</p>
          </Card>
        )}

        {/* Activity timeline (across all linked deals) */}
        <ContactActivityTimeline contactId={id} />
      </div>
    </div>
  );
}
