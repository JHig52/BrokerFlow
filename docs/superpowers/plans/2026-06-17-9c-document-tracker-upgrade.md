# Phase 9C — Document Tracker Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the binary checkbox checklist with a per-item status tracker (Not Requested → Requested → Received → Rejected → Expired) showing document progress, expiry dates, and a "Missing only" filter.

**Architecture:** New `deal_documents` table with `doc_status` enum. The `/api/deals/[id]/documents` route (GET + PATCH) already exists and handles first-open seeding from legacy `checked_docs`. Work here is: migration + UI rewrite of DocumentTracker. `checked_docs` column stays on `deals` for backward compat but stops being written.

**Tech Stack:** Next.js 16 App Router · TypeScript · Supabase · Tailwind CSS · Vitest (see 9A Task 0 for setup)

## Global Constraints

- `user_id` never from request body.
- API uses `createAdminClient()`.
- Mobile-first; touch targets ≥ 44×44px.
- `checked_docs` column kept on `deals` table — do not remove it.
- Money fields irrelevant to this plan.

---

## File Map

| Action | Path | Responsibility |
|--------|------|----------------|
| Create | `supabase/migrations/011_deal_documents.sql` | doc_status enum + deal_documents table + RLS + requested_at column |
| Create | `src/types/deal-documents.ts` | DealDocument interface + status helpers |
| Modify | `src/components/deals/DocumentTracker.tsx` | Full rewrite with status chips, expiry, filter |
| Create | `src/test/deal-documents.test.ts` | Unit tests for status helpers |

---

### Task 1: Migration — deal_documents table

**Files:**
- Create: `supabase/migrations/011_deal_documents.sql`

> Check `supabase/migrations/` for the next available number.

- [ ] **Step 1: Write the migration**

Create `supabase/migrations/011_deal_documents.sql`:

```sql
do $$ begin
  create type doc_status as enum ('not_requested', 'requested', 'received', 'rejected', 'expired');
exception when duplicate_object then null; end $$;

create table if not exists deal_documents (
  id           uuid primary key default gen_random_uuid(),
  deal_id      uuid references deals(id) on delete cascade not null,
  doc_key      text not null,
  label        text not null,
  status       doc_status default 'not_requested',
  requested_at timestamptz,
  received_at  timestamptz,
  expires_at   date,
  notes        text,
  updated_at   timestamptz default now(),
  unique(deal_id, doc_key)
);

create index if not exists deal_documents_deal_id_idx on deal_documents(deal_id);

alter table deal_documents enable row level security;

-- Access via deals table ownership check (deal_documents has no user_id column)
create policy "deal_documents_via_deal" on deal_documents for all
  using (
    exists (
      select 1 from deals where deals.id = deal_documents.deal_id
        and deals.user_id = auth.uid()
    )
  );
```

- [ ] **Step 2: Apply migration**

```bash
npx supabase db push
```

Expected: "Applied migration 011_deal_documents.sql"

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/011_deal_documents.sql
git commit -m "feat(db): add deal_documents table with doc_status enum"
```

---

### Task 2: TypeScript types

**Files:**
- Create: `src/types/deal-documents.ts`
- Create: `src/test/deal-documents.test.ts`

- [ ] **Step 1: Write failing test**

Create `src/test/deal-documents.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { nextStatus, isExpired, docProgress } from "@/types/deal-documents";

describe("nextStatus", () => {
  it("cycles not_requested → requested → received", () => {
    expect(nextStatus("not_requested")).toBe("requested");
    expect(nextStatus("requested")).toBe("received");
    expect(nextStatus("received")).toBe("not_requested");
  });
  it("cycles rejected → not_requested", () => {
    expect(nextStatus("rejected")).toBe("not_requested");
  });
  it("cycles expired → not_requested", () => {
    expect(nextStatus("expired")).toBe("not_requested");
  });
});

describe("isExpired", () => {
  it("returns true when expires_at is in the past", () => {
    expect(isExpired("2020-01-01")).toBe(true);
  });
  it("returns false when expires_at is in the future", () => {
    const future = new Date();
    future.setFullYear(future.getFullYear() + 2);
    expect(isExpired(future.toISOString().split("T")[0])).toBe(false);
  });
  it("returns false for null", () => {
    expect(isExpired(null)).toBe(false);
  });
});

describe("docProgress", () => {
  it("counts received documents", () => {
    const docs = [
      { status: "received" },
      { status: "received" },
      { status: "not_requested" },
    ] as { status: string }[];
    expect(docProgress(docs)).toEqual({ received: 2, total: 3 });
  });
});
```

- [ ] **Step 2: Run to confirm it fails**

```bash
npx vitest run src/test/deal-documents.test.ts
```

Expected: FAIL

- [ ] **Step 3: Create types file**

Create `src/types/deal-documents.ts`:

```typescript
export type DocStatus = "not_requested" | "requested" | "received" | "rejected" | "expired";

export interface DealDocument {
  id: string;
  dealId: string;
  docKey: string;
  label: string;
  status: DocStatus;
  requestedAt: string | null;
  receivedAt: string | null;
  expiresAt: string | null; // YYYY-MM-DD
  notes: string | null;
  updatedAt: string;
}

export const STATUS_LABELS: Record<DocStatus, string> = {
  not_requested: "Not Requested",
  requested:     "Requested",
  received:      "Received",
  rejected:      "Rejected",
  expired:       "Expired",
};

export const STATUS_CLASSES: Record<DocStatus, string> = {
  not_requested: "bg-gray-100 text-gray-500",
  requested:     "bg-blue-50 text-blue-600 border border-blue-100",
  received:      "bg-green-50 text-green-700 border border-green-100",
  rejected:      "bg-red-50 text-red-600 border border-red-100",
  expired:       "bg-orange-50 text-orange-600 border border-orange-200",
};

export function nextStatus(current: DocStatus): DocStatus {
  const cycle: DocStatus[] = ["not_requested", "requested", "received"];
  const idx = cycle.indexOf(current);
  if (idx !== -1) return cycle[(idx + 1) % cycle.length];
  return "not_requested"; // rejected or expired → reset
}

export function isExpired(date: string | null): boolean {
  if (!date) return false;
  return new Date(date) < new Date(new Date().toISOString().split("T")[0]);
}

export function mapDealDocument(row: Record<string, unknown>): DealDocument {
  return {
    id:          row.id as string,
    dealId:      row.deal_id as string,
    docKey:      row.doc_key as string,
    label:       row.label as string,
    status:      row.status as DocStatus,
    requestedAt: (row.requested_at as string | null) ?? null,
    receivedAt:  (row.received_at as string | null) ?? null,
    expiresAt:   (row.expires_at as string | null) ?? null,
    notes:       (row.notes as string | null) ?? null,
    updatedAt:   row.updated_at as string,
  };
}

export function docProgress(docs: { status: string }[]): { received: number; total: number } {
  return {
    received: docs.filter((d) => d.status === "received").length,
    total:    docs.length,
  };
}
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
npx vitest run src/test/deal-documents.test.ts
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/types/deal-documents.ts src/test/deal-documents.test.ts
git commit -m "feat: add DealDocument types with nextStatus and progress helpers"
```

---

### Task 3: Rewrite DocumentTracker component

**Files:**
- Modify: `src/components/deals/DocumentTracker.tsx`

- [ ] **Step 1: Read the current file**

Read `src/components/deals/DocumentTracker.tsx` before editing.

- [ ] **Step 2: Rewrite the component**

Replace the entire file with:

```typescript
"use client";

import { useState, useEffect } from "react";
import {
  type DealDocument, type DocStatus,
  STATUS_LABELS, STATUS_CLASSES,
  nextStatus, isExpired, mapDealDocument, docProgress,
} from "@/types/deal-documents";

interface Props {
  dealId: string;
}

export default function DocumentTracker({ dealId }: Props) {
  const [docs, setDocs]         = useState<DealDocument[]>([]);
  const [loading, setLoading]   = useState(true);
  const [missingOnly, setMissingOnly] = useState(false);
  const [updating, setUpdating] = useState<Set<string>>(new Set());
  const [editingExpiry, setEditingExpiry] = useState<string | null>(null);
  const [expiryInput, setExpiryInput]     = useState("");

  useEffect(() => {
    fetch(`/api/deals/${dealId}/documents`)
      .then((r) => r.ok ? r.json() : [])
      .then((rows: Record<string, unknown>[]) => setDocs(rows.map(mapDealDocument)))
      .finally(() => setLoading(false));
  }, [dealId]);

  async function cycleStatus(doc: DealDocument) {
    const newStatus = nextStatus(doc.status);
    setUpdating((s) => new Set(s).add(doc.docKey));
    setDocs((prev) => prev.map((d) => d.docKey === doc.docKey ? { ...d, status: newStatus } : d));
    const res = await fetch(`/api/deals/${dealId}/documents`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ doc_key: doc.docKey, status: newStatus }),
    });
    if (!res.ok) {
      // Rollback on failure
      setDocs((prev) => prev.map((d) => d.docKey === doc.docKey ? { ...d, status: doc.status } : d));
    }
    setUpdating((s) => { const n = new Set(s); n.delete(doc.docKey); return n; });
  }

  async function saveExpiry(doc: DealDocument) {
    setUpdating((s) => new Set(s).add(doc.docKey));
    const res = await fetch(`/api/deals/${dealId}/documents`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ doc_key: doc.docKey, status: doc.status, expires_at: expiryInput || null }),
    });
    if (res.ok) {
      setDocs((prev) => prev.map((d) => d.docKey === doc.docKey ? { ...d, expiresAt: expiryInput || null } : d));
    }
    setEditingExpiry(null);
    setExpiryInput("");
    setUpdating((s) => { const n = new Set(s); n.delete(doc.docKey); return n; });
  }

  const progress = docProgress(docs);
  const visible  = missingOnly ? docs.filter((d) => d.status !== "received") : docs;

  if (loading) return <p className="text-sm text-gray-400 text-center py-6">Loading…</p>;

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Documents</h2>
          <p className={`text-sm font-bold mt-0.5 ${progress.received === progress.total && progress.total > 0 ? "text-green-600" : "text-gray-800"}`}>
            {progress.received} of {progress.total} received
          </p>
        </div>
        <button
          onClick={() => setMissingOnly((v) => !v)}
          className={`text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors ${
            missingOnly ? "bg-blue-600 text-white border-blue-600" : "text-gray-500 border-gray-200 hover:border-blue-400"
          }`}
        >
          Missing only
        </button>
      </div>

      {/* Document rows */}
      {visible.length === 0 && (
        <p className="text-sm text-gray-400 text-center py-6">
          {missingOnly ? "All documents received!" : "No documents to track."}
        </p>
      )}

      <div className="space-y-2">
        {visible.map((doc) => {
          const expired = isExpired(doc.expiresAt);
          return (
            <div key={doc.docKey}
              className={`bg-white border rounded-xl px-4 py-3 ${expired ? "border-orange-200" : "border-gray-100"}`}>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-800 leading-tight">{doc.label}</p>
                  {doc.requestedAt && doc.status === "requested" && (
                    <p className="text-[10px] text-gray-400 mt-0.5">
                      Requested {new Date(doc.requestedAt).toLocaleDateString("en-PH", { month: "short", day: "numeric" })}
                    </p>
                  )}
                  {doc.expiresAt && (
                    <button
                      onClick={() => { setEditingExpiry(doc.docKey); setExpiryInput(doc.expiresAt ?? ""); }}
                      className={`text-[10px] mt-0.5 ${expired ? "text-orange-600 font-semibold" : "text-gray-400"} hover:underline`}
                    >
                      {expired ? "⚠ Expired " : "Expires "}{doc.expiresAt}
                    </button>
                  )}
                  {!doc.expiresAt && doc.status === "received" && (
                    <button
                      onClick={() => { setEditingExpiry(doc.docKey); setExpiryInput(""); }}
                      className="text-[10px] text-gray-300 hover:text-gray-500 mt-0.5"
                    >
                      + Add expiry
                    </button>
                  )}
                </div>
                <button
                  onClick={() => cycleStatus(doc)}
                  disabled={updating.has(doc.docKey)}
                  className={`shrink-0 text-[10px] font-semibold px-2.5 py-1 rounded-full transition-colors disabled:opacity-50 ${STATUS_CLASSES[doc.status]}`}
                >
                  {STATUS_LABELS[doc.status]}
                </button>
              </div>

              {/* Expiry date editor */}
              {editingExpiry === doc.docKey && (
                <div className="mt-2.5 flex items-center gap-2">
                  <input
                    type="date"
                    value={expiryInput}
                    onChange={(e) => setExpiryInput(e.target.value)}
                    className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button onClick={() => saveExpiry(doc)}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700">Save</button>
                  <button onClick={() => setEditingExpiry(null)}
                    className="text-xs text-gray-400 hover:text-gray-600">Cancel</button>
                </div>
              )}

              {doc.notes && <p className="text-xs text-gray-400 mt-1.5 leading-relaxed">{doc.notes}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Test in browser**

Navigate to a deal detail page. Open the Documents tab. Verify:
- "X of Y received" progress count shows
- Tapping a status chip cycles through the statuses
- "Missing only" filter hides received docs
- "Add expiry" link appears on received docs
- Expired docs show orange border and "⚠ Expired" label

- [ ] **Step 4: Commit**

```bash
git add src/components/deals/DocumentTracker.tsx
git commit -m "feat: rewrite DocumentTracker with status chips, expiry, and missing filter"
```
