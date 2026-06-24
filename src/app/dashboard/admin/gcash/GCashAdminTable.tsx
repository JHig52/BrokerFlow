"use client";

import { useState } from "react";

interface GCashRow {
  id: string;
  gcash_reference_number: string | null;
  subscription_status: string | null;
  created_at: string | null;
  updated_at: string | null;
  full_name: string | null;
  phone: string | null;
}

interface Props { rows: GCashRow[]; }

function fmtDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });
}

export default function GCashAdminTable({ rows }: Props) {
  const [statuses, setStatuses] = useState<Record<string, "idle" | "loading" | "done" | "error">>({});

  async function verify(id: string) {
    setStatuses((s) => ({ ...s, [id]: "loading" }));
    const res = await fetch("/api/admin/gcash-verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: id }),
    });
    setStatuses((s) => ({ ...s, [id]: res.ok ? "done" : "error" }));
  }

  if (rows.length === 0) {
    return (
      <div className="text-center py-16 text-sm text-gray-400">
        No pending GCash verifications.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-gray-200">
      <table className="w-full text-sm text-left">
        <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
          <tr>
            <th className="px-4 py-3">Name / Phone</th>
            <th className="px-4 py-3">GCash Ref #</th>
            <th className="px-4 py-3">Submitted</th>
            <th className="px-4 py-3">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {rows.map((row) => {
            const status = statuses[row.id] ?? "idle";
            return (
              <tr key={row.id} className={status === "done" ? "bg-green-50" : "bg-white"}>
                <td className="px-4 py-3">
                  <p className="font-medium text-gray-900">{row.full_name ?? "—"}</p>
                  <p className="text-xs text-gray-400">{row.phone ?? row.id}</p>
                </td>
                <td className="px-4 py-3 font-mono text-gray-700">
                  {row.gcash_reference_number ?? <span className="text-gray-400 italic">none</span>}
                </td>
                <td className="px-4 py-3 text-gray-500 text-xs">{fmtDate(row.created_at)}</td>
                <td className="px-4 py-3">
                  {status === "done" ? (
                    <span className="text-green-600 font-semibold text-xs">Verified ✓</span>
                  ) : status === "error" ? (
                    <span className="text-red-500 text-xs">Error — retry</span>
                  ) : (
                    <button
                      disabled={status === "loading"}
                      onClick={() => verify(row.id)}
                      className="text-xs font-semibold bg-[var(--ds-brand)] hover:bg-[var(--ds-brand-strong)] text-white px-3 py-1.5 rounded-lg disabled:opacity-50 transition-colors"
                    >
                      {status === "loading" ? "Verifying…" : "Mark Verified"}
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
