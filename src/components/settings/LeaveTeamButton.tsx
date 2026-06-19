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
        className="text-sm text-red-500 hover:text-red-600 font-medium"
      >
        Leave team
      </button>
    );
  }

  return (
    <div className="space-y-2">
      {error && <p className="text-xs text-red-600">{error}</p>}
      <p className="text-xs text-gray-500">
        Your shared inventory will go back to private. Are you sure?
      </p>
      <div className="flex gap-2">
        <button
          onClick={handleLeave}
          disabled={leaving}
          className="text-sm text-white bg-red-500 hover:bg-red-600 rounded-lg px-3 py-1.5 font-medium disabled:opacity-50 transition-colors"
        >
          {leaving ? "Leaving..." : "Confirm leave"}
        </button>
        <button
          onClick={() => setConfirm(false)}
          className="text-sm text-gray-500 hover:text-gray-700"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
