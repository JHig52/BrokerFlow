"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { formatPhp } from "@/types/plans";

export interface BrokerPayload {
  token: string;
  agent: { full_name: string };
  invite: { expires_at: string; is_claimed: boolean };
  summary: {
    total_deals:  number;
    total_value:  number; // centavos
    closed_deals: number;
    stale_deals:  number;
  };
  by_stage: Array<{ stage: string; label: string; count: number; value: number }>;
  recent_deals: Array<{
    id:               string;
    buyer_name:       string;
    stage:            string;
    stage_label:      string;
    developer:        string | null;
    project:          string | null;
    unit_price:       number | null;
    last_stage_change: string;
    is_stale:         boolean;
  }>;
}

const STAGE_COLORS: Record<string, string> = {
  new_lead:             "bg-slate-100 text-slate-600",
  site_visit_scheduled: "bg-sky-100 text-sky-700",
  site_visit_done:      "bg-blue-100 text-blue-700",
  reservation_fee_paid: "bg-violet-100 text-violet-700",
  cts_signed:           "bg-purple-100 text-purple-700",
  loan_financing:       "bg-amber-100 text-amber-700",
  rfo:                  "bg-orange-100 text-orange-700",
  turned_over:          "bg-emerald-100 text-emerald-700",
};

function daysAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return "today";
  if (days === 1) return "1 day ago";
  return `${days} days ago`;
}

function daysUntil(iso: string) {
  const diff = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / 86400000));
}

export default function BrokerView({
  data,
  isAuthenticated = false,
}: {
  data: BrokerPayload;
  isAuthenticated?: boolean;
}) {
  const { agent, invite, summary, by_stage, recent_deals, token } = data;
  const [copied, setCopied]       = useState(false);
  const [claiming, setClaiming]   = useState(false);
  const [claimMsg, setClaimMsg]   = useState("");

  // If redirected back here after auth with ?claim=1, auto-trigger claim
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("claim") === "1") {
      // Clean the URL then auto-claim
      window.history.replaceState({}, "", window.location.pathname);
      claimDashboard();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const expiresIn = daysUntil(invite.expires_at);
  const pageUrl   = typeof window !== "undefined" ? window.location.href : "";

  function copyLink() {
    navigator.clipboard.writeText(pageUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  async function claimDashboard() {
    setClaiming(true);
    setClaimMsg("");
    try {
      const res = await fetch(`/api/broker/${token}/claim`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        // If the user isn't logged in, redirect them to auth
        if (res.status === 401) {
          const redirect = encodeURIComponent(`/broker/${token}?claim=1`);
          window.location.href = `/auth/otp?redirect=${redirect}`;
          return;
        }
        setClaimMsg(json.error ?? "Something went wrong");
      } else {
        window.location.href = "/dashboard/broker";
      }
    } catch {
      setClaimMsg("Network error — please try again");
    } finally {
      setClaiming(false);
    }
  }

  const maxCount = Math.max(...by_stage.map((s) => s.count), 1);
  const activeStages = by_stage.filter((s) => s.count > 0);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-4 py-4">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide font-medium mb-0.5">
                Agent Pipeline
              </p>
              <h1 className="text-xl font-bold text-gray-900">{agent.full_name}</h1>
              {!isAuthenticated && (
                <p className="text-xs text-gray-400 mt-0.5">
                  Live view · Link expires in {expiresIn} day{expiresIn !== 1 ? "s" : ""}
                </p>
              )}
            </div>
            {!isAuthenticated && <button
              onClick={copyLink}
              className="flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 active:scale-95 transition-all"
            >
              {copied ? (
                <>
                  <svg className="w-4 h-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  <span className="text-emerald-600 font-medium">Copied!</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  <span>Share</span>
                </>
              )}
            </button>}

            {isAuthenticated && (
              <Link
                href="/dashboard/broker"
                className="flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 active:scale-95 transition-all"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
                </svg>
                All Agents
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-5 space-y-5">
        {/* Stats row */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Total Deals",    value: summary.total_deals,                   sub: "active pipeline"    },
            { label: "Contract Value", value: formatPhp(summary.total_value),        sub: "total"              },
            { label: "Turned Over",    value: summary.closed_deals,                  sub: "completed deals"    },
            { label: "Need Follow-up", value: summary.stale_deals,  danger: summary.stale_deals > 0, sub: "3+ days no update" },
          ].map(({ label, value, sub, danger }) => (
            <div key={label} className="bg-white rounded-xl border border-gray-100 p-3 shadow-sm">
              <p className="text-xs text-gray-400 font-medium">{label}</p>
              <p className={`text-xl font-bold mt-0.5 ${danger ? "text-amber-500" : "text-gray-900"}`}>
                {value}
              </p>
              <p className="text-[10px] text-gray-400 mt-0.5">{sub}</p>
            </div>
          ))}
        </div>

        {/* Pipeline by stage */}
        <section className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-4 pt-4 pb-2">
            <h2 className="text-sm font-semibold text-gray-700">Pipeline Breakdown</h2>
          </div>
          <div className="divide-y divide-gray-50">
            {by_stage.map(({ stage, label, count, value }) => {
              const pct = count === 0 ? 0 : Math.round((count / maxCount) * 100);
              return (
                <div key={stage} className="px-4 py-2.5 flex items-center gap-3">
                  <div className="w-28 flex-shrink-0">
                    <p className="text-xs text-gray-600 leading-tight">{label}</p>
                  </div>
                  <div className="flex-1 flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${count > 0 ? "bg-blue-500" : ""}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className={`text-xs font-semibold w-4 text-right ${count > 0 ? "text-gray-800" : "text-gray-300"}`}>
                      {count}
                    </span>
                  </div>
                  <div className="w-20 text-right">
                    <span className="text-[10px] text-gray-400">
                      {value > 0 ? formatPhp(value) : "—"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          {activeStages.length === 0 && (
            <p className="px-4 pb-4 text-sm text-gray-400">No deals in pipeline yet.</p>
          )}
        </section>

        {/* Recent deals */}
        {recent_deals.length > 0 && (
          <section className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-4 pt-4 pb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-700">Recent Deals</h2>
              <span className="text-xs text-gray-400">{recent_deals.length} shown</span>
            </div>
            <div className="divide-y divide-gray-50">
              {recent_deals.map((deal) => (
                <div key={deal.id} className="px-4 py-3 flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium text-gray-900 truncate">{deal.buyer_name}</p>
                      {deal.is_stale && (
                        <span className="text-[10px] text-amber-600 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5 font-medium flex-shrink-0">
                          ⚠ Stale
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 truncate mt-0.5">
                      {[deal.developer, deal.project].filter(Boolean).join(" · ") || "No project"}
                    </p>
                    <p className="text-[10px] text-gray-400 mt-1">
                      Updated {daysAgo(deal.last_stage_change)}
                    </p>
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${STAGE_COLORS[deal.stage] ?? "bg-gray-100 text-gray-600"}`}>
                      {deal.stage_label}
                    </span>
                    {deal.unit_price != null && deal.unit_price > 0 && (
                      <p className="text-xs text-gray-400 mt-1">{formatPhp(deal.unit_price)}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Team upgrade CTA — only shown to non-authenticated visitors */}
        {!isAuthenticated && (
          <section className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl p-5 text-white shadow-md">
            <h2 className="text-base font-bold mb-1">Track your whole team in one place</h2>
            <p className="text-sm text-blue-100 mb-4 leading-relaxed">
              BrokerFlow Team gives you a live view of all your agents&apos; pipelines, deal progress,
              and follow-up alerts — starting at ₱1,799/month for up to 8 agents.
            </p>
            <a
              href="/checkout?plan=team"
              className="inline-flex items-center gap-2 bg-white text-blue-700 font-semibold text-sm px-4 py-2.5 rounded-lg hover:bg-blue-50 active:scale-95 transition-all shadow-sm"
            >
              Get BrokerFlow Team
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </a>
          </section>
        )}

        {/* Save to dashboard — only for unauthenticated visitors */}
        {!isAuthenticated && (
          <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
            <h2 className="text-sm font-semibold text-gray-800 mb-1">Already on BrokerFlow?</h2>
            <p className="text-xs text-gray-500 mb-3">
              Save this agent to your broker dashboard to track their pipeline anytime — no token needed.
            </p>
            {claimMsg && (
              <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2 mb-3">{claimMsg}</p>
            )}
            {invite.is_claimed ? (
              <div className="flex items-center gap-2 text-xs text-emerald-600">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                This agent is already saved to a broker dashboard.
              </div>
            ) : (
              <button
                onClick={claimDashboard}
                disabled={claiming}
                className="w-full py-2.5 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 active:scale-95 transition-all disabled:opacity-50"
              >
                {claiming ? "Saving…" : "Save to My Dashboard"}
              </button>
            )}
          </section>
        )}

        {/* Footer */}
        <p className="text-center text-xs text-gray-400 pb-4">
          Powered by{" "}
          <Link href="/" className="underline underline-offset-2 hover:text-gray-600">
            BrokerFlow
          </Link>
          {" "}· Read-only view for brokers
        </p>
      </main>
    </div>
  );
}
