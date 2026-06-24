import { notFound } from "next/navigation";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

const STAGE_LABELS: Record<string, string> = {
  new_lead:             "New Lead",
  site_visit_scheduled: "Site Visit Scheduled",
  site_visit_done:      "Site Visit Done",
  reservation_fee_paid: "Reservation Fee Paid",
  cts_signed:           "CTS Signed",
  loan_financing:       "Loan / Financing",
  rfo:                  "RFO",
  turned_over:          "Turned Over",
};

const STAGE_COLORS: Record<string, string> = {
  new_lead:             "bg-gray-100 text-gray-500",
  site_visit_scheduled: "bg-[var(--ds-brand-soft)] text-[var(--ds-brand)]",
  site_visit_done:      "bg-indigo-100 text-indigo-600",
  reservation_fee_paid: "bg-violet-100 text-violet-600",
  cts_signed:           "bg-purple-100 text-purple-600",
  loan_financing:       "bg-amber-100 text-amber-700",
  rfo:                  "bg-orange-100 text-orange-700",
  turned_over:          "bg-green-100 text-green-700",
};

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
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 px-5 pt-6 pb-5 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <Link href="/dashboard/contacts" className="text-gray-400 hover:text-gray-600 active:scale-95 transition-all">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
          </Link>
          <div className="w-9 h-9 rounded-full bg-[var(--ds-brand-soft)] flex items-center justify-center shrink-0">
            <span className="text-sm font-bold text-[var(--ds-brand)]">{initials(contact.full_name)}</span>
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-gray-900 leading-none">{contact.full_name}</h1>
            <p className="text-xs text-gray-400 mt-0.5">{activeDeals.length} deal{activeDeals.length !== 1 ? "s" : ""}</p>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-5 space-y-3">
        {/* Stats row */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-white rounded-2xl border border-gray-100 p-4 text-center">
            <p className="text-2xl font-extrabold text-gray-900">{inProgress.length}</p>
            <p className="text-xs text-gray-400 mt-0.5">Active</p>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 p-4 text-center">
            <p className="text-2xl font-extrabold text-green-600">{turnedOver.length}</p>
            <p className="text-xs text-gray-400 mt-0.5">Closed</p>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 p-4 text-center">
            <p className="text-lg font-extrabold text-[var(--ds-brand)] leading-tight">{phpFmt(totalCommission)}</p>
            <p className="text-xs text-gray-400 mt-0.5">Unit value</p>
          </div>
        </div>

        {/* Contact info */}
        {infoRows.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <p className="text-[10px] font-bold tracking-[0.15em] uppercase text-gray-400 mb-4">Contact Info</p>
            <div className="space-y-3">
              {infoRows.map((r) => (
                <div key={r.label} className="flex gap-3">
                  <span className="text-xs text-gray-400 w-24 shrink-0 pt-0.5">{r.label}</span>
                  <span className="text-sm text-gray-700">{r.value}</span>
                </div>
              ))}
              {contact.notes && (
                <div className="flex gap-3">
                  <span className="text-xs text-gray-400 w-24 shrink-0 pt-0.5">Notes</span>
                  <span className="text-sm text-gray-700 whitespace-pre-line">{contact.notes}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Active deals */}
        {inProgress.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <p className="text-[10px] font-bold tracking-[0.15em] uppercase text-gray-400 mb-4">Active Deals</p>
            <ul className="space-y-3">
              {inProgress.map((deal: { id: string; stage: string; developer?: string; project?: string; unit_type?: string; unit_price?: number; last_stage_change: string }) => (
                <li key={deal.id}>
                  <Link
                    href={`/dashboard/deals/${deal.id}`}
                    className="flex items-center gap-3 hover:bg-gray-50 rounded-xl -mx-2 px-2 py-2 transition-colors active:scale-[0.99]"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">
                        {deal.developer ?? "—"} · {deal.project ?? "—"}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {deal.unit_type ?? ""} · {phpFmt(deal.unit_price)} · {daysAgo(deal.last_stage_change)}
                      </p>
                    </div>
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${STAGE_COLORS[deal.stage] ?? "bg-gray-100 text-gray-500"}`}>
                      {STAGE_LABELS[deal.stage] ?? deal.stage}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Turned over deals */}
        {turnedOver.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <p className="text-[10px] font-bold tracking-[0.15em] uppercase text-gray-400 mb-4">Closed Deals</p>
            <ul className="space-y-3">
              {turnedOver.map((deal: { id: string; stage: string; developer?: string; project?: string; unit_price?: number; updated_at: string }) => (
                <li key={deal.id}>
                  <Link
                    href={`/dashboard/deals/${deal.id}`}
                    className="flex items-center gap-3 hover:bg-gray-50 rounded-xl -mx-2 px-2 py-2 transition-colors active:scale-[0.99]"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-500 truncate">
                        {deal.developer ?? "—"} · {deal.project ?? "—"}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">{phpFmt(deal.unit_price)}</p>
                    </div>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-green-100 text-green-700 shrink-0">
                      Turned Over
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
