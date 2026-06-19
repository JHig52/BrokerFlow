# Phase 9B — Interaction Log Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the free-text activity log with a structured interaction log (Call / Message / Visit / Email / Meeting / Note) that tracks next actions with due dates, surfaces overdue items on deal cards, and drives the follow-up drawer.

**Architecture:** New `interactions` table with `interaction_type` enum. API routes at `/api/deals/[id]/interactions` already exist (GET, POST, DELETE). Work here is: migration, UI rewrite of InteractionLog component, FollowUpDrawer upgrade to pull from `next_action_date`, and DealCard badge.

**Tech Stack:** Next.js 16 App Router · TypeScript · Supabase · Tailwind CSS · Vitest (see 9A Task 0 for setup)

## Global Constraints

- `user_id` never from request body — always `resolveUserId()`.
- API routes use `createAdminClient()`.
- Mobile-first: 390px min width. Touch targets ≥ 44×44px.
- Free-text `deal_activity` rows continue to exist — the interaction log is additive, not a replacement of existing data.
- `next_action_date` is a `date` column (no time component), stored in PH local date (YYYY-MM-DD).

---

## File Map

| Action | Path | Responsibility |
|--------|------|----------------|
| Create | `supabase/migrations/010_interactions.sql` | interaction_type enum + interactions table + RLS |
| Create | `src/types/interactions.ts` | Interaction interface + INTERACTION_TYPES map |
| Modify | `src/components/deals/InteractionLog.tsx` | Full rewrite — structured log with type selector + next action |
| Modify | `src/components/layout/FollowUpDrawer.tsx` | Pull overdue next actions; stale deals as fallback |
| Modify | `src/components/pipeline/DealCard.tsx` | Show orange dot when next action is today or overdue |
| Create | `src/test/interactions.test.ts` | Unit tests for interaction helpers |

---

### Task 1: Migration — interactions table

**Files:**
- Create: `supabase/migrations/010_interactions.sql`

> Check `supabase/migrations/` for the correct next migration number.

- [ ] **Step 1: Write the migration**

Create `supabase/migrations/010_interactions.sql`:

```sql
do $$ begin
  create type interaction_type as enum ('call', 'message', 'site_visit', 'email', 'meeting', 'note');
exception when duplicate_object then null; end $$;

create table if not exists interactions (
  id               uuid primary key default gen_random_uuid(),
  deal_id          uuid references deals(id) on delete cascade not null,
  user_id          uuid references auth.users not null,
  type             interaction_type not null,
  summary          text,
  next_action      text,
  next_action_date date,
  created_at       timestamptz default now()
);

create index if not exists interactions_deal_id_idx         on interactions(deal_id);
create index if not exists interactions_next_action_date_idx on interactions(next_action_date) where next_action_date is not null;
create index if not exists interactions_user_id_date_idx    on interactions(user_id, next_action_date) where next_action_date is not null;

alter table interactions enable row level security;

create policy "interactions_own" on interactions for all
  using  (auth.uid() = user_id)
  with check (auth.uid() = user_id);
```

- [ ] **Step 2: Apply migration**

```bash
npx supabase db push
```

Expected: "Applied migration 010_interactions.sql"

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/010_interactions.sql
git commit -m "feat(db): add interactions table with interaction_type enum"
```

---

### Task 2: TypeScript types

**Files:**
- Create: `src/types/interactions.ts`
- Create: `src/test/interactions.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/test/interactions.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { isOverdue, INTERACTION_ICONS } from "@/types/interactions";

describe("isOverdue", () => {
  it("returns true when next_action_date is in the past", () => {
    expect(isOverdue("2020-01-01")).toBe(true);
  });
  it("returns false when next_action_date is in the future", () => {
    const future = new Date();
    future.setDate(future.getDate() + 7);
    expect(isOverdue(future.toISOString().split("T")[0])).toBe(false);
  });
  it("returns false for null", () => {
    expect(isOverdue(null)).toBe(false);
  });
});

describe("INTERACTION_ICONS", () => {
  it("has an icon for every valid type", () => {
    const types = ["call","message","site_visit","email","meeting","note"];
    for (const t of types) {
      expect(INTERACTION_ICONS[t]).toBeTruthy();
    }
  });
});
```

- [ ] **Step 2: Run to confirm it fails**

```bash
npx vitest run src/test/interactions.test.ts
```

Expected: FAIL — "isOverdue is not a function"

- [ ] **Step 3: Create types file**

Create `src/types/interactions.ts`:

```typescript
export type InteractionType = "call" | "message" | "site_visit" | "email" | "meeting" | "note";

export interface Interaction {
  id: string;
  dealId: string;
  userId: string;
  type: InteractionType;
  summary: string | null;
  nextAction: string | null;
  nextActionDate: string | null; // YYYY-MM-DD
  createdAt: string;
}

export const INTERACTION_LABELS: Record<InteractionType, string> = {
  call:       "Call",
  message:    "Message",
  site_visit: "Site Visit",
  email:      "Email",
  meeting:    "Meeting",
  note:       "Note",
};

export const INTERACTION_ICONS: Record<string, string> = {
  call:       "📞",
  message:    "💬",
  site_visit: "🏠",
  email:      "✉️",
  meeting:    "🤝",
  note:       "📝",
};

export function mapInteraction(row: Record<string, unknown>): Interaction {
  return {
    id:             row.id as string,
    dealId:         row.deal_id as string,
    userId:         row.user_id as string,
    type:           row.type as InteractionType,
    summary:        (row.summary as string | null) ?? null,
    nextAction:     (row.next_action as string | null) ?? null,
    nextActionDate: (row.next_action_date as string | null) ?? null,
    createdAt:      row.created_at as string,
  };
}

export function isOverdue(date: string | null): boolean {
  if (!date) return false;
  return new Date(date) < new Date(new Date().toISOString().split("T")[0]);
}

export function isDueToday(date: string | null): boolean {
  if (!date) return false;
  return date === new Date().toISOString().split("T")[0];
}
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
npx vitest run src/test/interactions.test.ts
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/types/interactions.ts src/test/interactions.test.ts
git commit -m "feat: add Interaction types and isOverdue/isDueToday helpers"
```

---

### Task 3: Rewrite InteractionLog component

**Files:**
- Modify: `src/components/deals/InteractionLog.tsx`

- [ ] **Step 1: Read the current file**

Read `src/components/deals/InteractionLog.tsx` before editing.

- [ ] **Step 2: Rewrite the component**

Replace the entire file with:

```typescript
"use client";

import { useState, useEffect } from "react";
import { type Interaction, type InteractionType, INTERACTION_LABELS, INTERACTION_ICONS, mapInteraction, isOverdue, isDueToday } from "@/types/interactions";

const TYPES: InteractionType[] = ["call", "message", "site_visit", "email", "meeting", "note"];

interface Props {
  dealId: string;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
}

export default function InteractionLog({ dealId }: Props) {
  const [items, setItems]             = useState<Interaction[]>([]);
  const [loading, setLoading]         = useState(true);
  const [showForm, setShowForm]       = useState(false);
  const [submitting, setSubmitting]   = useState(false);
  const [type, setType]               = useState<InteractionType>("call");
  const [summary, setSummary]         = useState("");
  const [nextAction, setNextAction]   = useState("");
  const [nextDate, setNextDate]       = useState("");

  useEffect(() => {
    fetch(`/api/deals/${dealId}/interactions`)
      .then((r) => r.ok ? r.json() : [])
      .then((rows: Record<string, unknown>[]) => setItems(rows.map(mapInteraction)))
      .finally(() => setLoading(false));
  }, [dealId]);

  async function handleSubmit() {
    if (!summary.trim() && !nextAction.trim()) return;
    setSubmitting(true);
    const res = await fetch(`/api/deals/${dealId}/interactions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type,
        summary:          summary.trim() || null,
        next_action:      nextAction.trim() || null,
        next_action_date: nextDate || null,
      }),
    });
    if (res.ok) {
      const row = await res.json();
      setItems((prev) => [mapInteraction(row), ...prev]);
      setSummary(""); setNextAction(""); setNextDate(""); setType("call"); setShowForm(false);
    }
    setSubmitting(false);
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/deals/${dealId}/interactions?interaction_id=${id}`, { method: "DELETE" });
    if (res.ok) setItems((prev) => prev.filter((i) => i.id !== id));
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Interaction Log</h2>
        <button onClick={() => setShowForm((v) => !v)}
          className="text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors">
          {showForm ? "Cancel" : "+ Log Interaction"}
        </button>
      </div>

      {/* Log form */}
      {showForm && (
        <div className="bg-gray-50 rounded-2xl p-4 space-y-3 border border-gray-200">
          {/* Type selector */}
          <div className="flex flex-wrap gap-1.5">
            {TYPES.map((t) => (
              <button key={t} onClick={() => setType(t)}
                className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                  type === t ? "bg-blue-600 border-blue-600 text-white" : "border-gray-200 text-gray-600 hover:border-blue-400"
                }`}>
                {INTERACTION_ICONS[t]} {INTERACTION_LABELS[t]}
              </button>
            ))}
          </div>

          <textarea
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="What happened? What was discussed?"
            rows={3}
            className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none bg-white"
          />

          <input
            type="text"
            value={nextAction}
            onChange={(e) => setNextAction(e.target.value)}
            placeholder="Next action (optional)"
            className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          />

          {nextAction.trim() && (
            <div>
              <label className="block text-xs text-gray-500 mb-1">Due date</label>
              <input
                type="date"
                value={nextDate}
                onChange={(e) => setNextDate(e.target.value)}
                className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              />
            </div>
          )}

          <button onClick={handleSubmit} disabled={submitting || (!summary.trim() && !nextAction.trim())}
            className="w-full bg-blue-600 text-white text-sm font-semibold py-2.5 rounded-xl hover:bg-blue-700 disabled:opacity-40 transition-colors">
            {submitting ? "Saving…" : "Save"}
          </button>
        </div>
      )}

      {/* Log list */}
      {loading && <p className="text-sm text-gray-400 text-center py-6">Loading…</p>}
      {!loading && items.length === 0 && (
        <p className="text-sm text-gray-400 text-center py-6">No interactions logged yet.</p>
      )}
      <div className="space-y-2">
        {items.map((item) => (
          <div key={item.id} className="bg-white border border-gray-100 rounded-xl p-3.5 space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-base leading-none">{INTERACTION_ICONS[item.type]}</span>
                <span className="text-xs font-semibold text-gray-700">{INTERACTION_LABELS[item.type]}</span>
                <span className="text-[10px] text-gray-400">{formatDate(item.createdAt)}</span>
              </div>
              <button onClick={() => handleDelete(item.id)}
                className="text-gray-300 hover:text-red-400 transition-colors shrink-0">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            {item.summary && <p className="text-sm text-gray-700 leading-relaxed">{item.summary}</p>}
            {item.nextAction && (
              <div className={`flex items-center gap-1.5 text-xs rounded-lg px-2.5 py-1.5 w-fit ${
                isOverdue(item.nextActionDate)  ? "bg-red-50 text-red-700 border border-red-100" :
                isDueToday(item.nextActionDate) ? "bg-amber-50 text-amber-700 border border-amber-100" :
                "bg-blue-50 text-blue-700 border border-blue-100"
              }`}>
                <span>→ {item.nextAction}</span>
                {item.nextActionDate && (
                  <span className="opacity-70">
                    · {isOverdue(item.nextActionDate) ? "overdue" : isDueToday(item.nextActionDate) ? "today" : item.nextActionDate}
                  </span>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Test in browser**

Navigate to any deal detail page, open the Interactions tab. Verify:
- Log form opens/closes
- All 6 type buttons work
- Submitting creates a new entry at the top
- Next action with due date shows correct colour (red=overdue, amber=today, blue=future)
- Delete button removes entry

- [ ] **Step 4: Commit**

```bash
git add src/components/deals/InteractionLog.tsx
git commit -m "feat: rewrite InteractionLog with structured types and next-action tracking"
```

---

### Task 4: DealCard — next action badge

**Files:**
- Modify: `src/components/pipeline/DealCard.tsx`

The deal data fetched for the pipeline board doesn't currently include next-action info. The simplest approach is to add an optional `nextActionDate` field to the `Deal` type and populate it from the API.

- [ ] **Step 1: Add nextActionDate to Deal type**

Open `src/types/deals.ts`. In the `Deal` interface, add:

```typescript
nextActionDate?: string | null; // YYYY-MM-DD from most recent interaction
```

- [ ] **Step 2: Update deals API to include next action date**

Open `src/app/api/deals/route.ts`. Update `DEAL_SELECT` to:

```typescript
const DEAL_SELECT = "id, stage, buyer_name, project, developer, unit_no, unit_type, unit_price, updated_at, last_stage_change, interactions(next_action_date, created_at)";
```

And in `mapRow` in `PipelineBoard.tsx`, add:

```typescript
nextActionDate: (() => {
  const interactions = (row as Record<string, unknown[]>).interactions;
  if (!Array.isArray(interactions) || interactions.length === 0) return null;
  const withDate = (interactions as Record<string, string | null>[])
    .filter((i) => i.next_action_date)
    .sort((a, b) => (b.next_action_date ?? "").localeCompare(a.next_action_date ?? ""));
  return withDate[0]?.next_action_date ?? null;
})(),
```

- [ ] **Step 3: Add the badge to DealCard**

Open `src/components/pipeline/DealCard.tsx`. Read the file first, then find where the card content renders and add an orange dot before (or after) the client name:

```tsx
{/* Next action overdue/today badge */}
{deal.nextActionDate && (
  new Date(deal.nextActionDate) <= new Date(new Date().toISOString().split("T")[0])
) && (
  <span
    title="Next action due"
    className="inline-block w-2 h-2 rounded-full bg-orange-400 shrink-0"
    aria-label="Next action due"
  />
)}
```

- [ ] **Step 4: Test in browser**

Add an interaction with a past next-action date on a deal. Return to the pipeline board — that deal card should show the orange dot.

- [ ] **Step 5: Commit**

```bash
git add src/types/deals.ts src/app/api/deals/route.ts src/components/pipeline/PipelineBoard.tsx src/components/pipeline/DealCard.tsx
git commit -m "feat: show next-action overdue badge on deal cards"
```

---

### Task 5: FollowUpDrawer — pull from next_action_date

**Files:**
- Modify: `src/components/layout/FollowUpDrawer.tsx`
- Create: `src/app/api/followups/route.ts` (if it doesn't exist — check first)

- [ ] **Step 1: Check existing followups API**

Read `src/app/api/followups/route.ts` to see what it currently returns.

- [ ] **Step 2: Update followups API to include next-action items first**

Open `src/app/api/followups/route.ts`. The route should return two categories merged:
1. Deals where the agent has a `next_action_date` that is today or overdue (from `interactions` table)
2. Deals where `last_stage_change` is older than 3 days and stage is not `turned_over` (existing stale logic)

Update/add the GET handler:

```typescript
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

export async function GET() {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = await createAdminClient();
  const today = new Date().toISOString().split("T")[0];
  const staleThreshold = new Date(Date.now() - 3 * 86400000).toISOString();

  // 1. Deals with overdue/today next action
  const { data: actionDeals } = await admin
    .from("interactions")
    .select("deal_id, next_action, next_action_date, deals!inner(id, buyer_name, stage, developer, last_stage_change)")
    .eq("user_id", userId)
    .lte("next_action_date", today)
    .not("deals.stage", "eq", "turned_over")
    .order("next_action_date", { ascending: true })
    .limit(20);

  // 2. Stale deals (no recent stage change) not already covered by action items
  const actionDealIds = new Set((actionDeals ?? []).map((r) => r.deal_id));
  const { data: staleDeals } = await admin
    .from("deals")
    .select("id, buyer_name, stage, developer, last_stage_change")
    .eq("user_id", userId)
    .neq("stage", "turned_over")
    .lt("last_stage_change", staleThreshold)
    .is("deleted_at", null)
    .is("archived_at", null)
    .order("last_stage_change", { ascending: true })
    .limit(20);

  const stale = (staleDeals ?? []).filter((d) => !actionDealIds.has(d.id));

  return NextResponse.json({
    action_items: actionDeals ?? [],
    stale_deals:  stale,
  });
}
```

- [ ] **Step 3: Read FollowUpDrawer to understand current rendering**

Read `src/components/layout/FollowUpDrawer.tsx`.

- [ ] **Step 4: Update FollowUpDrawer to show action items before stale deals**

Find where deals are rendered. Update to show two sections:

```tsx
{/* Next actions due */}
{actionItems.length > 0 && (
  <div className="mb-4">
    <p className="text-[10px] font-bold tracking-widest uppercase text-orange-500 mb-2 px-1">Due Now</p>
    {actionItems.map((item) => (
      <DrawerDealRow
        key={item.deal_id}
        dealId={item.deal_id}
        name={item.deals?.buyer_name ?? ""}
        sub={item.next_action ?? ""}
        badge={item.next_action_date === today ? "Today" : "Overdue"}
        badgeCls="bg-orange-50 text-orange-600 border-orange-200"
      />
    ))}
  </div>
)}

{/* Stale deals */}
{staleDeals.length > 0 && (
  <div>
    <p className="text-[10px] font-bold tracking-widest uppercase text-gray-400 mb-2 px-1">Stale (3+ days)</p>
    {staleDeals.map((deal) => (
      <DrawerDealRow
        key={deal.id}
        dealId={deal.id}
        name={deal.buyer_name}
        sub={deal.developer ?? ""}
      />
    ))}
  </div>
)}
```

(Adapt to the actual structure of FollowUpDrawer — this is illustrative. Match existing component patterns.)

- [ ] **Step 5: Test in browser**

Add an interaction with a past `next_action_date` on a deal. Open the follow-up drawer. Verify the deal appears under "Due Now" above stale deals.

- [ ] **Step 6: Commit**

```bash
git add src/app/api/followups/route.ts src/components/layout/FollowUpDrawer.tsx
git commit -m "feat: follow-up drawer shows overdue next actions before stale deals"
```
