"use client";

import { useState, useEffect } from "react";
import TeamInviteSection from "./TeamInviteSection";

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
      <div className="min-h-screen bg-gray-50 pb-24">
        <header className="bg-white border-b border-gray-100 px-5 pt-8 pb-5">
          <div className="max-w-2xl mx-auto">
            <p className="text-[10px] font-bold tracking-[0.15em] uppercase text-gray-400 mb-1">BrokerFlow</p>
            <div className="h-7 w-24 bg-gray-100 rounded animate-pulse" />
          </div>
        </header>
        <div className="max-w-2xl mx-auto px-4 py-5 space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-24 bg-white rounded-2xl border border-gray-100 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <header className="bg-white border-b border-gray-100 px-5 pt-8 pb-5 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto">
          <p className="text-[10px] font-bold tracking-[0.15em] uppercase text-gray-400 mb-1">BrokerFlow</p>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 leading-none">Team</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-5 space-y-4">

        {/* Invite section — always visible so any agent can start a team */}
        <section className="bg-white rounded-2xl border border-gray-100 p-5">
          <h2 className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-4">
            Invite Members
          </h2>
          <TeamInviteSection />
        </section>

        {/* Member list */}
        {data?.isOwner && data.members.length > 0 && (
          <section className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <div className="px-5 pt-4 pb-2">
              <h2 className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400">
                Members ({data.members.length})
              </h2>
            </div>
            <div className="divide-y divide-gray-50">
              {data.members.map((m) => (
                <div key={m.id} className="flex items-center justify-between px-5 py-3.5">
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{m.full_name}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {m.active_deals} active deal{m.active_deals !== 1 ? "s" : ""} &middot; Joined {formatDate(m.joined_at)}
                    </p>
                  </div>
                  <button
                    onClick={() => removeMember(m.id)}
                    disabled={removing === m.id}
                    className="text-xs text-red-500 hover:text-red-600 disabled:opacity-50 font-medium"
                  >
                    {removing === m.id ? "Removing..." : "Remove"}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {data?.isOwner && data.members.length === 0 && (
          <p className="text-center text-sm text-gray-400 py-4">
            No members yet. Share the invite link above to add agents to your team.
          </p>
        )}
      </div>
    </div>
  );
}
