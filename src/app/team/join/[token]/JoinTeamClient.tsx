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
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 text-center space-y-4">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-600 mb-2">
            <span className="text-white font-bold text-lg">BF</span>
          </div>

          {invalid && (
            <>
              <h1 className="text-lg font-bold text-gray-900">Link invalid or expired</h1>
              <p className="text-sm text-gray-500">
                Ask your team owner to generate a new invite link.
              </p>
            </>
          )}

          {!invalid && !info && (
            <p className="text-sm text-gray-400">Checking invite link...</p>
          )}

          {info && !joined && (
            <>
              <h1 className="text-lg font-bold text-gray-900">
                Join {info.ownerName}&apos;s team
              </h1>
              <p className="text-sm text-gray-500">
                You will be able to share inventory listings with this team.
                Your deals and contacts remain private.
              </p>
              {error && (
                <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
              )}
              <button
                onClick={handleJoin}
                disabled={joining}
                className="w-full bg-blue-600 text-white rounded-lg py-2.5 text-sm font-semibold hover:bg-blue-700 active:scale-[0.98] disabled:opacity-50 transition-all"
              >
                {joining ? "Joining..." : "Join Team"}
              </button>
              <button
                onClick={() => router.push("/dashboard/pipeline")}
                className="text-xs text-gray-400 hover:text-gray-600 underline"
              >
                Cancel
              </button>
            </>
          )}

          {joined && (
            <>
              <h1 className="text-lg font-bold text-gray-900">You joined the team</h1>
              <p className="text-sm text-gray-500">Redirecting to your pipeline...</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
