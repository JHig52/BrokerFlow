"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import type { Contact } from "@/types/crm";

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

const STAGE_COLORS: Record<string, string> = {
  new_lead:              "bg-gray-100 text-gray-500",
  site_visit_scheduled:  "bg-[var(--ds-brand-soft)] text-[var(--ds-brand)]",
  site_visit_done:       "bg-indigo-100 text-indigo-600",
  reservation_fee_paid:  "bg-violet-100 text-violet-600",
  cts_signed:            "bg-purple-100 text-purple-600",
  loan_financing:        "bg-amber-100 text-amber-700",
  rfo:                   "bg-orange-100 text-orange-700",
  turned_over:           "bg-green-100 text-green-700",
};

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
    <div className="min-h-screen bg-gray-50 pb-24">
      <header className="bg-white border-b border-gray-100 px-5 pt-8 pb-5 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto">
          <p className="text-[10px] font-bold tracking-[0.15em] uppercase text-gray-400 mb-1">BrokerFlow</p>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 leading-none">Contacts</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-4 space-y-3">
        {/* Search */}
        <div className="relative">
          <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, phone, or email…"
            className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ds-brand)]"
          />
        </div>

        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-100 p-4 h-20 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center">
            <p className="text-sm text-red-500">Failed to load contacts. Please refresh.</p>
          </div>
        ) : contacts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center">
            {query ? (
              <p className="text-sm text-gray-400">No contacts match &quot;{query}&quot;</p>
            ) : (
              <>
                <p className="text-sm font-medium text-gray-600 mb-1">No contacts yet</p>
                <p className="text-xs text-gray-400">Contacts are created automatically when you add deals.</p>
              </>
            )}
          </div>
        ) : (
          <ul className="space-y-2">
            {contacts.map((c) => {
              const liveDeals = (c.deals ?? []).filter((d) => !d.deleted_at && !d.archived_at);
              const activeDeals = liveDeals.filter((d) => d.stage !== "turned_over");
              const latestDeal = activeDeals[0] ?? liveDeals[0];

              return (
                <li key={c.id}>
                  <Link
                    href={`/dashboard/contacts/${c.id}`}
                    className="flex items-center gap-3.5 bg-white rounded-2xl border border-gray-100 p-4 hover:border-[var(--ds-brand-medium)] hover:shadow-sm active:scale-[0.99] transition-all"
                  >
                    {/* Avatar */}
                    <div className="w-10 h-10 rounded-full bg-[var(--ds-brand-soft)] flex items-center justify-center shrink-0">
                      <span className="text-sm font-bold text-[var(--ds-brand)]">{initials(c.full_name)}</span>
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-gray-900 truncate">{c.full_name}</p>
                      <p className="text-xs text-gray-400 truncate mt-0.5">
                        {c.phone ?? c.email ?? c.occupation ?? "No contact info"}
                      </p>
                    </div>

                    {/* Deal count + stage */}
                    <div className="shrink-0 text-right">
                      {latestDeal && (
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${STAGE_COLORS[latestDeal.stage] ?? "bg-gray-100 text-gray-500"}`}>
                          {STAGE_LABELS[latestDeal.stage] ?? latestDeal.stage}
                        </span>
                      )}
                      {liveDeals.length > 1 && (
                        <p className="text-[11px] text-gray-400 mt-1">{liveDeals.length} deals</p>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        {!loading && contacts.length > 0 && (
          <p className="text-center text-xs text-gray-300">{contacts.length} contact{contacts.length !== 1 ? "s" : ""}</p>
        )}
      </div>
    </div>
  );
}
