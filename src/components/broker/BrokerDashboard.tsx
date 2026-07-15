"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { formatPhp } from "@/types/plans";
import type { StageId } from "@/types/deals";
import { stageDotColor } from "@/components/ui/StageDot";
import Card from "@/components/ui/Card";
import Skeleton from "@/components/ui/Skeleton";

interface Props {
  isTeamPlan?: boolean;
}

interface AgentSummary {
  agent_user_id: string;
  full_name:     string;
  linked_at:     string;
  summary: {
    total_deals:  number;
    total_value:  number;
    closed_deals: number;
    stale_deals:  number;
  };
  by_stage: Record<string, number>;
}

const STAGES: StageId[] = [
  "new_lead", "site_visit_scheduled", "site_visit_done",
  "reservation_fee_paid", "cts_signed", "loan_financing", "rfo", "turned_over",
];

const STAGE_LABELS: Record<string, string> = {
  new_lead:               "New Lead",
  site_visit_scheduled:   "Site Visit",
  site_visit_done:        "Visit Done",
  reservation_fee_paid:   "Reserved",
  cts_signed:             "CTS",
  loan_financing:         "Financing",
  rfo:                    "RFO",
  turned_over:            "Closed",
};

function daysAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return "today";
  if (days === 1) return "1 day ago";
  return `${days} days ago`;
}

function initials(name: string) {
  return name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

export default function BrokerDashboard({ isTeamPlan = false }: Props) {
  const [agents,  setAgents]  = useState<AgentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState("");

  useEffect(() => {
    fetch("/api/broker/agents")
      .then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.json(); })
      .then((data: AgentSummary[]) => { setAgents(data); setLoading(false); })
      .catch(() => { setError("Couldn't load agents. Try refreshing."); setLoading(false); });
  }, []);

  if (loading) {
    return (
      <div className="p-6 space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} height={128} radius="lg" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center">
        <p className="text-sm mb-3" style={{ color: "var(--ds-danger)" }}>{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="text-sm underline"
          style={{ color: "var(--ds-brand)" }}
        >
          Retry
        </button>
      </div>
    );
  }

  // Aggregate totals across all agents
  const totalDeals  = agents.reduce((s, a) => s + a.summary.total_deals, 0);
  const totalValue  = agents.reduce((s, a) => s + a.summary.total_value, 0);
  const totalClosed = agents.reduce((s, a) => s + a.summary.closed_deals, 0);
  const totalStale  = agents.reduce((s, a) => s + a.summary.stale_deals, 0);

  return (
    <div className="min-h-screen pb-20" style={{ background: "var(--ds-bg-soft)" }}>
      {/* Header */}
      <header className="sticky top-0 z-10 px-4 py-4" style={{ background: "var(--ds-bg)", borderBottom: "1px solid var(--ds-border)" }}>
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <Link
            href="/dashboard/settings"
            className="p-1 -ml-1 transition-colors"
            style={{ color: "var(--ds-text-subtle)" }}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
          </Link>
          <div>
            <h1 className="text-lg font-bold" style={{ color: "var(--ds-text-heading)" }}>My Team</h1>
            <p className="text-xs mt-0.5" style={{ color: "var(--ds-text-subtle)" }}>
              {agents.length} agent{agents.length !== 1 ? "s" : ""} linked
            </p>
          </div>
          {isTeamPlan && (
            <span className="ml-auto text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: "var(--ds-brand-soft)", color: "var(--ds-brand)" }}>
              Team Plan
            </span>
          )}
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-5 space-y-5">
        {agents.length === 0 ? (
          /* Empty state */
          <Card padding="md" radius="lg" className="text-center py-8">
            <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3" style={{ background: "var(--ds-brand-softer)" }}>
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} style={{ color: "var(--ds-brand)" }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <h2 className="font-semibold mb-1" style={{ color: "var(--ds-text-heading)" }}>No agents yet</h2>
            <p className="text-sm mb-4 max-w-xs mx-auto" style={{ color: "var(--ds-text-subtle)" }}>
              Ask your agents to generate an invite link from their BrokerFlow settings,
              then click &ldquo;Save to My Dashboard.&rdquo;
            </p>
          </Card>
        ) : (
          <>
            {/* Team summary stats */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Total Deals",    value: totalDeals                        },
                { label: "Pipeline Value", value: formatPhp(totalValue)             },
                { label: "Closed",         value: totalClosed                       },
                { label: "Need Follow-up", value: totalStale, danger: totalStale > 0 },
              ].map(({ label, value, danger }) => (
                <Card key={label} padding="sm" radius="base">
                  <p className="text-xs" style={{ color: "var(--ds-text-subtle)" }}>{label}</p>
                  <p className="text-xl font-bold mt-0.5 tnums" style={{ color: danger ? "var(--ds-warning)" : "var(--ds-text-heading)" }}>
                    {value}
                  </p>
                </Card>
              ))}
            </div>

            {/* Agent cards */}
            <div className="space-y-3">
              {agents.map((agent) => (
                <Card
                  key={agent.agent_user_id}
                  padding="none"
                  radius="base"
                  className="overflow-hidden"
                >
                  {/* Agent header */}
                  <div className="px-4 pt-4 pb-3 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: "var(--ds-brand-soft)" }}>
                      <span className="text-xs font-bold" style={{ color: "var(--ds-brand)" }}>{initials(agent.full_name)}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate" style={{ color: "var(--ds-text-heading)" }}>{agent.full_name}</p>
                      <p className="text-[10px]" style={{ color: "var(--ds-text-subtle)" }}>Linked {daysAgo(agent.linked_at ?? "")}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-bold tnums" style={{ color: "var(--ds-text-heading)" }}>{agent.summary.total_deals}</p>
                      <p className="text-[10px]" style={{ color: "var(--ds-text-subtle)" }}>deals</p>
                    </div>
                  </div>

                  {/* Mini pipeline bar */}
                  <div className="px-4 pb-3">
                    <div className="flex gap-px rounded-md overflow-hidden h-2">
                      {STAGES.map((stage) => {
                        const count = agent.by_stage[stage] ?? 0;
                        const pct   = agent.summary.total_deals > 0
                          ? (count / agent.summary.total_deals) * 100
                          : 0;
                        if (count === 0) return null;
                        return (
                          <div
                            key={stage}
                            className="h-full"
                            style={{ width: `${pct}%`, background: stageDotColor(stage) }}
                            title={`${STAGE_LABELS[stage]}: ${count}`}
                          />
                        );
                      })}
                    </div>
                    {/* Stage labels */}
                    <div className="flex gap-1 mt-2 flex-wrap">
                      {STAGES.filter((s) => (agent.by_stage[s] ?? 0) > 0).map((stage) => (
                        <span key={stage} className="text-[9px] rounded px-1.5 py-0.5" style={{ color: "var(--ds-text-subtle)", background: "var(--ds-bg-soft)" }}>
                          {STAGE_LABELS[stage]} {agent.by_stage[stage]}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Bottom row */}
                  <div className="px-4 py-2 flex items-center justify-between" style={{ borderTop: "1px solid var(--ds-border)" }}>
                    <div className="flex items-center gap-3 text-xs" style={{ color: "var(--ds-text-subtle)" }}>
                      <span>{formatPhp(agent.summary.total_value)} total</span>
                      {agent.summary.stale_deals > 0 && (
                        <span style={{ color: "var(--ds-warning)" }}>
                          {agent.summary.stale_deals} stale
                        </span>
                      )}
                    </div>
                    <Link
                      href={`/dashboard/broker/${agent.agent_user_id}`}
                      className="text-xs font-medium"
                      style={{ color: "var(--ds-brand)" }}
                    >
                      View pipeline →
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          </>
        )}

        {/* Team plan upsell — only shown if NOT already on team/brokerage */}
        {!isTeamPlan && <Card padding="md" radius="base" className="text-white" style={{ background: "var(--ds-brand)" }}>
          <h2 className="text-sm font-bold mb-1">Upgrade to Team Plan</h2>
          <p className="text-xs mb-3 leading-relaxed" style={{ color: "rgba(255,255,255,0.8)" }}>
            Covers up to 8 agents under one subscription (no individual plans needed).
            Starting at ₱1,799/month.
          </p>
          <Link
            href="/checkout?plan=team"
            className="inline-flex items-center gap-1.5 font-semibold text-xs px-3 py-2 rounded-lg active:scale-95 transition-all"
            style={{ background: "#fff", color: "var(--ds-brand)" }}
          >
            Upgrade to Team
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </Link>
        </Card>}
      </div>
    </div>
  );
}
