"use client";

import { useState, useEffect } from "react";
import TeamInviteSection from "./TeamInviteSection";
import PageHeader from "@/components/ui/PageHeader";
import Card from "@/components/ui/Card";
import CountBadge from "@/components/ui/CountBadge";
import Skeleton from "@/components/ui/Skeleton";

interface Member {
  id:           string;
  full_name:    string;
  joined_at:    string;
  active_deals: number;
}

interface TeamData {
  isOwner:   boolean;
  isMember:  boolean;
  ownerName: string | null;
  members:   Member[];
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-PH", {
    month: "short",
    day:   "numeric",
    year:  "numeric",
  });
}

export default function TeamDashboard() {
  const [data,     setData]     = useState<TeamData | null>(null);
  const [loading,  setLoading]  = useState(true);
  const [removing, setRemoving] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/team/members")
      .then((r) => r.ok ? r.json() : null)
      .then((d: TeamData | null) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  async function removeMember(memberId: string) {
    setRemoving(memberId);
    const res = await fetch(`/api/team/members?memberId=${memberId}`, { method: "DELETE" });
    if (res.ok || res.status === 204) {
      setData((prev) =>
        prev ? { ...prev, members: prev.members.filter((m) => m.id !== memberId) } : prev
      );
    }
    setRemoving(null);
  }

  if (loading) {
    return (
      <div className="min-h-screen pb-24" style={{ background: "var(--ds-bg-soft)" }}>
        <div className="px-5 pt-8 pb-5" style={{ background: "var(--ds-bg)", borderBottom: "1px solid var(--ds-border)" }}>
          <div className="max-w-2xl mx-auto">
            <Skeleton height={10} className="w-20 mb-2" />
            <Skeleton height={28} className="w-24" />
          </div>
        </div>
        <div className="max-w-2xl mx-auto px-4 py-5 space-y-3">
          {[1, 2].map((i) => (
            <Card key={i} padding="md" radius="lg">
              <Skeleton height={16} className="w-full" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24" style={{ background: "var(--ds-bg-soft)" }}>
      <PageHeader title="Team" />

      <div className="max-w-2xl mx-auto px-4 py-5 space-y-4">

        {/* Invite section — always visible so any agent can start a team */}
        <Card padding="md" radius="lg">
          <h2 className="mb-4" style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--tracking-widest)", color: "var(--ds-text-subtle)" }}>
            Invite Members
          </h2>
          <TeamInviteSection />
        </Card>

        {/* Member list */}
        {data?.isOwner && data.members.length > 0 && (
          <Card padding="none" radius="lg" className="overflow-hidden">
            <div className="px-5 pt-4 pb-2 flex items-center gap-2">
              <h2 style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--tracking-widest)", color: "var(--ds-text-subtle)" }}>
                Members
              </h2>
              <CountBadge count={data.members.length} tone="neutral" />
            </div>
            <div>
              {data.members.map((m, i) => (
                <div key={m.id} className="flex items-center justify-between px-5 py-3.5" style={i > 0 ? { borderTop: "1px solid var(--ds-border)" } : undefined}>
                  <div>
                    <p className="text-sm font-semibold" style={{ color: "var(--ds-text-heading)" }}>{m.full_name}</p>
                    <p className="text-xs mt-0.5" style={{ color: "var(--ds-text-subtle)" }}>
                      {m.active_deals} active deal{m.active_deals !== 1 ? "s" : ""} &middot; Joined {formatDate(m.joined_at)}
                    </p>
                  </div>
                  <button
                    onClick={() => removeMember(m.id)}
                    disabled={removing === m.id}
                    className="text-xs disabled:opacity-50 font-medium min-h-[44px] min-w-[44px] flex items-center justify-end"
                    style={{ color: "var(--ds-danger)" }}
                  >
                    {removing === m.id ? "Removing..." : "Remove"}
                  </button>
                </div>
              ))}
            </div>
          </Card>
        )}

        {data?.isOwner && data.members.length === 0 && (
          <p className="text-center text-sm py-4" style={{ color: "var(--ds-text-subtle)" }}>
            No members yet. Share the invite link above to add agents to your team.
          </p>
        )}
      </div>
    </div>
  );
}
