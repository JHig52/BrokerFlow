"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import type { Contact } from "@/types/crm";
import type { StageId } from "@/types/deals";
import PageHeader from "@/components/ui/PageHeader";
import Card from "@/components/ui/Card";
import SearchInput from "@/components/ui/SearchInput";
import Skeleton from "@/components/ui/Skeleton";
import StageDot from "@/components/ui/StageDot";

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

function initials(name: string) {
  return name.split(" ").slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
}

// Short stage labels for the list badge (copy unchanged)
const STAGE_LABELS: Record<string, string> = {
  new_lead:              "New Lead",
  site_visit_scheduled:  "Site Visit",
  site_visit_done:       "Visit Done",
  reservation_fee_paid:  "Reserved",
  cts_signed:            "CTS Signed",
  loan_financing:        "Financing",
  rfo:                   "RFO",
  turned_over:           "Turned Over",
};

type ContactWithDeals = Contact & {
  deals?: { id: string; stage: string; developer?: string; project?: string; deleted_at?: string | null; archived_at?: string | null }[];
};

export default function ContactsPage() {
  const [contacts, setContacts] = useState<ContactWithDeals[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(false);
  const [query, setQuery]       = useState("");
  const debouncedQuery          = useDebounce(query, 250);

  const fetchContacts = useCallback(async (q: string) => {
    const url = q ? `/api/contacts?q=${encodeURIComponent(q)}` : "/api/contacts";
    try {
      const res = await fetch(url);
      if (res.ok) { setContacts(await res.json()); setError(false); }
      else setError(true);
    } catch { setError(true); }
    setLoading(false);
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchContacts(debouncedQuery); }, [debouncedQuery, fetchContacts]);

  return (
    <div className="min-h-screen pb-24" style={{ background: "var(--ds-bg-soft)" }}>
      <PageHeader title="Contacts" />

      <div className="max-w-2xl mx-auto px-4 py-4 space-y-3">
        {/* Search — debounce (250ms) stays in the page; SearchInput is presentational */}
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search by name, phone, or email…"
          ariaLabel="Search contacts"
        />

        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} height={80} radius="lg" />
            ))}
          </div>
        ) : error ? (
          <Card radius="lg" className="p-8 text-center">
            <p className="text-sm" style={{ color: "var(--ds-danger-text)" }}>
              Failed to load contacts. Please refresh.
            </p>
          </Card>
        ) : contacts.length === 0 ? (
          <Card radius="lg" className="p-8 text-center">
            {query ? (
              <p className="text-sm" style={{ color: "var(--ds-text-subtle)" }}>
                No contacts match &quot;{query}&quot;
              </p>
            ) : (
              <>
                <p className="text-sm font-medium mb-1" style={{ color: "var(--ds-text-body)" }}>
                  No contacts yet
                </p>
                <p className="text-xs" style={{ color: "var(--ds-text-subtle)" }}>
                  Contacts are created automatically when you add deals.
                </p>
              </>
            )}
          </Card>
        ) : (
          <ul className="space-y-2">
            {contacts.map((c) => {
              const liveDeals = (c.deals ?? []).filter((d) => !d.deleted_at && !d.archived_at);
              const activeDeals = liveDeals.filter((d) => d.stage !== "turned_over");
              const latestDeal = activeDeals[0] ?? liveDeals[0];
              const knownStage = latestDeal && latestDeal.stage in STAGE_LABELS;

              return (
                <li key={c.id}>
                  <Card
                    as={Link}
                    href={`/dashboard/contacts/${c.id}`}
                    interactive
                    padding="sm"
                    radius="lg"
                    className="flex items-center gap-3.5"
                  >
                    {/* Avatar */}
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                      style={{ background: "var(--ds-brand-soft)" }}
                    >
                      <span className="text-sm font-bold" style={{ color: "var(--ds-brand)" }}>
                        {initials(c.full_name)}
                      </span>
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold truncate" style={{ color: "var(--ds-text-heading)" }}>
                        {c.full_name}
                      </p>
                      <p className="text-xs truncate mt-0.5" style={{ color: "var(--ds-text-subtle)" }}>
                        {c.phone ?? c.email ?? c.occupation ?? "No contact info"}
                      </p>
                    </div>

                    {/* Deal count + stage (F-04: labelled stage dot) */}
                    <div className="shrink-0 text-right">
                      {latestDeal &&
                        (knownStage ? (
                          <StageDot
                            stage={latestDeal.stage as StageId}
                            labelText={STAGE_LABELS[latestDeal.stage]}
                          />
                        ) : (
                          <span className="text-xs font-semibold" style={{ color: "var(--ds-text-subtle)" }}>
                            {latestDeal.stage}
                          </span>
                        ))}
                      {liveDeals.length > 1 && (
                        <p className="text-[11px] mt-1 tnums" style={{ color: "var(--ds-text-subtle)" }}>
                          {liveDeals.length} deals
                        </p>
                      )}
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}

        {!loading && contacts.length > 0 && (
          <p className="text-center text-xs tnums" style={{ color: "var(--ds-text-subtle)" }}>
            {contacts.length} contact{contacts.length !== 1 ? "s" : ""}
          </p>
        )}
      </div>
    </div>
  );
}
