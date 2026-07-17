"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface TokenInfo {
  ownerName: string;
  expires_at: string;
}

export default function JoinTeamClient({ token }: { token: string }) {
  const router = useRouter();
  const [info,    setInfo]    = useState<TokenInfo | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [joining, setJoining] = useState(false);
  const [joined,  setJoined]  = useState(false);
  const [error,   setError]   = useState("");

  useEffect(() => {
    fetch(`/api/team/invite/${token}`)
      .then((r) => {
        if (!r.ok) { setInvalid(true); return null; }
        return r.json();
      })
      .then((d: TokenInfo | null) => { if (d) setInfo(d); })
      .catch(() => setInvalid(true));
  }, [token]);

  async function handleJoin() {
    setJoining(true);
    setError("");
    try {
      const res = await fetch(`/api/team/invite/${token}/join`, { method: "POST" });
      const d   = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Failed to join");
      setJoined(true);
      setTimeout(() => router.push("/dashboard/pipeline"), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setJoining(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "var(--ds-bg-soft)" }}>
      <div className="w-full max-w-sm">
        <div className="rounded-2xl p-6 text-center space-y-4" style={{ background: "var(--ds-bg)", border: "1px solid var(--ds-border)" }}>
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl mb-2" style={{ background: "var(--ds-brand)" }}>
            <span className="text-white font-bold text-lg">BF</span>
          </div>

          {invalid && (
            <>
              <h1 className="text-lg font-bold" style={{ color: "var(--ds-text-heading)" }}>Link invalid or expired</h1>
              <p className="text-sm" style={{ color: "var(--ds-text-subtle)" }}>
                Ask your team owner to generate a new invite link.
              </p>
            </>
          )}

          {!invalid && !info && (
            <p className="text-sm" style={{ color: "var(--ds-text-subtle)" }}>Checking invite link...</p>
          )}

          {info && !joined && (
            <>
              <h1 className="text-lg font-bold" style={{ color: "var(--ds-text-heading)" }}>
                Join {info.ownerName}&apos;s team
              </h1>
              <p className="text-sm" style={{ color: "var(--ds-text-subtle)" }}>
                You will be able to share inventory listings with this team.
                Your deals and contacts remain private.
              </p>
              {error && (
                <p className="text-sm rounded-lg px-3 py-2" style={{ color: "var(--ds-danger)", background: "var(--ds-danger-bg)" }}>{error}</p>
              )}
              <button
                onClick={handleJoin}
                disabled={joining}
                className="w-full text-white rounded-xl py-3 text-sm font-semibold min-h-[44px] pointer-fine:hover:opacity-90 active:scale-[0.98] disabled:opacity-50 transition-all"
                style={{ background: "var(--ds-brand)" }}
              >
                {joining ? "Joining..." : "Join Team"}
              </button>
              <button
                onClick={() => router.push("/dashboard/pipeline")}
                className="text-xs underline min-h-[44px] flex items-center justify-center mx-auto pointer-fine:hover:opacity-70 transition-opacity"
                style={{ color: "var(--ds-text-subtle)" }}
              >
                Cancel
              </button>
            </>
          )}

          {joined && (
            <>
              <h1 className="text-lg font-bold" style={{ color: "var(--ds-text-heading)" }}>You joined the team</h1>
              <p className="text-sm" style={{ color: "var(--ds-text-subtle)" }}>Redirecting to your pipeline...</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
