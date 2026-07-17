"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LeaveTeamButton() {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error,   setError]   = useState("");

  async function handleLeave() {
    setLeaving(true);
    setError("");
    try {
      const res = await fetch("/api/team/leave", { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to leave team");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLeaving(false);
      setConfirm(false);
    }
  }

  if (!confirm) {
    return (
      <button
        onClick={() => setConfirm(true)}
        className="text-sm font-medium min-h-[44px] flex items-center"
        style={{ color: "var(--ds-danger)" }}
      >
        Leave team
      </button>
    );
  }

  return (
    <div className="space-y-2">
      {error && <p className="text-xs" style={{ color: "var(--ds-danger)" }}>{error}</p>}
      <p className="text-xs" style={{ color: "var(--ds-text-subtle)" }}>
        Your shared inventory will go back to private. Are you sure?
      </p>
      <div className="flex gap-2">
        <button
          onClick={handleLeave}
          disabled={leaving}
          className="text-sm text-white rounded-lg px-3 py-2 font-medium disabled:opacity-50 transition-colors min-h-[44px]"
          style={{ background: "var(--ds-danger)" }}
        >
          {leaving ? "Leaving..." : "Confirm leave"}
        </button>
        <button
          onClick={() => setConfirm(false)}
          className="text-sm min-h-[44px] px-2 flex items-center"
          style={{ color: "var(--ds-text-subtle)" }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
