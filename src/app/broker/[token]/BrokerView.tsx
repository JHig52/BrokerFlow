"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { formatPhp } from "@/types/plans";
import Card from "@/components/ui/Card";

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
      setClaimMsg("Network error. Please try again.");
    } finally {
      setClaiming(false);
    }
  }

  const maxCount = Math.max(...by_stage.map((s) => s.count), 1);
  const activeStages = by_stage.filter((s) => s.count > 0);

  return (
    <div className="min-h-screen" style={{ background: "var(--ds-bg-soft)" }}>
      {/* Header */}
      <header className="px-4 py-4" style={{ background: "var(--ds-bg)", borderBottom: "1px solid var(--ds-border)" }}>
        <div className="max-w-2xl mx-auto">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-wide font-medium mb-0.5" style={{ color: "var(--ds-text-subtle)" }}>
                Agent Pipeline
              </p>
              <h1 className="text-xl font-bold" style={{ color: "var(--ds-text-heading)" }}>{agent.full_name}</h1>
              {!isAuthenticated && (
                <p className="text-xs mt-0.5" style={{ color: "var(--ds-text-subtle)" }}>
                  Live view · Link expires in {expiresIn} day{expiresIn !== 1 ? "s" : ""}
                </p>
              )}
            </div>
            {!isAuthenticated && <button
              onClick={copyLink}
              className="flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm transition-all active:scale-95"
              style={{ borderColor: "var(--ds-border)", color: "var(--ds-text-body)" }}
            >
              {copied ? (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ color: "var(--ds-success)" }}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  <span className="font-medium" style={{ color: "var(--ds-success)" }}>Copied!</span>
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
                className="flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm transition-all active:scale-95"
                style={{ borderColor: "var(--ds-border)", color: "var(--ds-text-body)" }}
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
            <Card key={label} padding="sm" radius="base">
              <p className="text-xs font-medium" style={{ color: "var(--ds-text-subtle)" }}>{label}</p>
              <p className="text-xl font-bold mt-0.5 tnums" style={{ color: danger ? "var(--ds-warning)" : "var(--ds-text-heading)" }}>
                {value}
              </p>
              <p className="text-[10px] mt-0.5" style={{ color: "var(--ds-text-subtle)" }}>{sub}</p>
            </Card>
          ))}
        </div>

        {/* Pipeline by stage */}
        <Card padding="none" radius="base" className="overflow-hidden">
          <div className="px-4 pt-4 pb-2">
            <h2 className="text-sm font-semibold" style={{ color: "var(--ds-text-body)" }}>Pipeline Breakdown</h2>
          </div>
          <div>
            {by_stage.map(({ stage, label, count, value }, i) => {
              const pct = count === 0 ? 0 : Math.round((count / maxCount) * 100);
              return (
                <div key={stage} className="px-4 py-2.5 flex items-center gap-3" style={i > 0 ? { borderTop: "1px solid var(--ds-border)" } : undefined}>
                  <div className="w-28 flex-shrink-0">
                    <p className="text-xs leading-tight" style={{ color: "var(--ds-text-body)" }}>{label}</p>
                  </div>
                  <div className="flex-1 flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--ds-bg-medium)" }}>
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, background: count > 0 ? "var(--ds-brand)" : "transparent" }}
                      />
                    </div>
                    <span className="text-xs font-semibold w-4 text-right tnums" style={{ color: count > 0 ? "var(--ds-text-heading)" : "var(--ds-text-subtle)" }}>
                      {count}
                    </span>
                  </div>
                  <div className="w-20 text-right">
                    <span className="text-[10px]" style={{ color: "var(--ds-text-subtle)" }}>
                      {value > 0 ? formatPhp(value) : "—"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          {activeStages.length === 0 && (
            <p className="px-4 pb-4 text-sm" style={{ color: "var(--ds-text-subtle)" }}>No deals in pipeline yet.</p>
          )}
        </Card>

        {/* Recent deals */}
        {recent_deals.length > 0 && (
          <Card padding="none" radius="base" className="overflow-hidden">
            <div className="px-4 pt-4 pb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold" style={{ color: "var(--ds-text-body)" }}>Recent Deals</h2>
              <span className="text-xs" style={{ color: "var(--ds-text-subtle)" }}>{recent_deals.length} shown</span>
            </div>
            <div>
              {recent_deals.map((deal, i) => (
                <div key={deal.id} className="px-4 py-3 flex items-start gap-3" style={i > 0 ? { borderTop: "1px solid var(--ds-border)" } : undefined}>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium truncate" style={{ color: "var(--ds-text-heading)" }}>{deal.buyer_name}</p>
                      {deal.is_stale && (
                        <span className="text-[10px] rounded px-1.5 py-0.5 font-medium flex-shrink-0" style={{ color: "var(--ds-warning)", background: "var(--ds-warning-bg)", border: "1px solid var(--ds-warning)" }}>
                          Stale
                        </span>
                      )}
                    </div>
                    <p className="text-xs truncate mt-0.5" style={{ color: "var(--ds-text-subtle)" }}>
                      {[deal.developer, deal.project].filter(Boolean).join(" · ") || "No project"}
                    </p>
                    <p className="text-[10px] mt-1" style={{ color: "var(--ds-text-subtle)" }}>
                      Updated {daysAgo(deal.last_stage_change)}
                    </p>
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: "var(--ds-bg-soft)", color: "var(--ds-text-body)" }}>
                      {deal.stage_label}
                    </span>
                    {deal.unit_price != null && deal.unit_price > 0 && (
                      <p className="text-xs mt-1" style={{ color: "var(--ds-text-subtle)" }}>{formatPhp(deal.unit_price)}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Team upgrade CTA — only shown to non-authenticated visitors */}
        {!isAuthenticated && (
          <Card padding="md" radius="base" className="text-white" style={{ background: "var(--ds-brand)" }}>
            <h2 className="text-base font-bold mb-1">Track your whole team in one place</h2>
            <p className="text-sm mb-4 leading-relaxed" style={{ color: "rgba(255,255,255,0.85)" }}>
              BrokerFlow Team gives you a live view of all your agents&apos; pipelines, deal progress,
              and follow-up alerts, starting at ₱1,799/month for up to 8 agents.
            </p>
            <a
              href="/checkout?plan=team"
              className="inline-flex items-center gap-2 font-semibold text-sm px-4 py-2.5 rounded-lg active:scale-95 transition-all"
              style={{ background: "#fff", color: "var(--ds-brand)" }}
            >
              Get BrokerFlow Team
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </a>
          </Card>
        )}

        {/* Save to dashboard — only for unauthenticated visitors */}
        {!isAuthenticated && (
          <Card padding="md" radius="base">
            <h2 className="text-sm font-semibold mb-1" style={{ color: "var(--ds-text-heading)" }}>Already on BrokerFlow?</h2>
            <p className="text-xs mb-3" style={{ color: "var(--ds-text-subtle)" }}>
              Save this agent to your broker dashboard to track their pipeline anytime. No token needed.
            </p>
            {claimMsg && (
              <p className="text-xs rounded-lg px-3 py-2 mb-3" style={{ color: "var(--ds-danger)", background: "var(--ds-danger-bg)" }}>{claimMsg}</p>
            )}
            {invite.is_claimed ? (
              <div className="flex items-center gap-2 text-xs" style={{ color: "var(--ds-success)" }}>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                This agent is already saved to a broker dashboard.
              </div>
            ) : (
              <button
                onClick={claimDashboard}
                disabled={claiming}
                className="w-full py-2.5 rounded-lg border text-sm font-medium transition-all active:scale-95 disabled:opacity-50"
                style={{ borderColor: "var(--ds-border)", color: "var(--ds-text-body)" }}
              >
                {claiming ? "Saving…" : "Save to My Dashboard"}
              </button>
            )}
          </Card>
        )}

        {/* Footer */}
        <p className="text-center text-xs pb-4" style={{ color: "var(--ds-text-subtle)" }}>
          Powered by{" "}
          <Link href="/" className="underline underline-offset-2">
            BrokerFlow
          </Link>
          {" "}· Read-only view for brokers
        </p>
      </main>
    </div>
  );
}
