"use client";

import { useState } from "react";
import Card from "@/components/ui/Card";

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
      <Card padding="md" radius="lg">
        <p className="text-center py-8 text-sm" style={{ color: "var(--ds-text-subtle)" }}>
          No pending GCash verifications.
        </p>
      </Card>
    );
  }

  return (
    <Card padding="none" radius="lg" className="overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead style={{ background: "var(--ds-bg-soft)" }}>
          <tr>
            <th className="px-4 py-3 text-xs uppercase tracking-wide font-semibold" style={{ color: "var(--ds-text-subtle)" }}>Name / Phone</th>
            <th className="px-4 py-3 text-xs uppercase tracking-wide font-semibold" style={{ color: "var(--ds-text-subtle)" }}>GCash Ref #</th>
            <th className="px-4 py-3 text-xs uppercase tracking-wide font-semibold" style={{ color: "var(--ds-text-subtle)" }}>Submitted</th>
            <th className="px-4 py-3 text-xs uppercase tracking-wide font-semibold" style={{ color: "var(--ds-text-subtle)" }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const status = statuses[row.id] ?? "idle";
            return (
              <tr key={row.id} style={{ borderTop: "1px solid var(--ds-border)", background: status === "done" ? "var(--ds-success-bg)" : "var(--ds-bg)" }}>
                <td className="px-4 py-3">
                  <p className="font-medium" style={{ color: "var(--ds-text-heading)" }}>{row.full_name ?? "—"}</p>
                  <p className="text-xs" style={{ color: "var(--ds-text-subtle)" }}>{row.phone ?? row.id}</p>
                </td>
                <td className="px-4 py-3 font-mono" style={{ color: "var(--ds-text-body)" }}>
                  {row.gcash_reference_number ?? <span className="italic" style={{ color: "var(--ds-text-subtle)" }}>none</span>}
                </td>
                <td className="px-4 py-3 text-xs" style={{ color: "var(--ds-text-subtle)" }}>{fmtDate(row.created_at)}</td>
                <td className="px-4 py-3">
                  {status === "done" ? (
                    <span className="font-semibold text-xs" style={{ color: "var(--ds-success)" }}>Verified ✓</span>
                  ) : status === "error" ? (
                    <span className="text-xs" style={{ color: "var(--ds-danger)" }}>Error: retry</span>
                  ) : (
                    <button
                      disabled={status === "loading"}
                      onClick={() => verify(row.id)}
                      className="text-xs font-semibold text-white px-3 py-2 rounded-lg disabled:opacity-50 transition-colors min-h-[44px]"
                      style={{ background: "var(--ds-brand)" }}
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
    </Card>
  );
}
