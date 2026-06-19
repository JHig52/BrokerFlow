# Phase 9A — Contact Layer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give every buyer a persistent profile linked across all their deals, with type-ahead search on deal creation and phone-based duplicate detection.

**Architecture:** New `contacts` table owned per `user_id` with RLS. Deals FK to `contacts.id` via optional `contact_id`. On deal creation, agent searches existing contacts by name/phone; if none match, a new contact is created atomically. Lazy migration: existing deals keep their buyer_* fields, contact is linked only when the agent opens AddDealModal.

**Tech Stack:** Next.js 16 App Router · TypeScript · Supabase (admin client) · Tailwind CSS · Vitest (tests)

## Global Constraints

- All money in integer centavos. Phone numbers accept +63 prefix.
- `user_id` is NEVER taken from request body — always from `resolveUserId()`.
- API routes use `createAdminClient()` — never the user client for writes.
- Mobile-first: 390px min width. Touch targets ≥ 44×44px.
- Commission data never leaves the device.
- RLS: contacts are private per `user_id`.

---

## File Map

| Action | Path | Responsibility |
|--------|------|----------------|
| Create | `supabase/migrations/009_contacts.sql` | contacts table + RLS + contact_id FK on deals |
| Create | `src/types/contacts.ts` | Contact interface + row mapper |
| Create | `src/app/api/contacts/[id]/route.ts` | GET · PATCH · DELETE a single contact |
| Modify | `src/app/api/deals/route.ts` | Create contact atomically on deal POST if no contact_id |
| Create | `src/components/contacts/ContactList.tsx` | Searchable contact list UI |
| Create | `src/components/contacts/ContactDetail.tsx` | Contact detail with linked deals |
| Create | `src/app/dashboard/contacts/page.tsx` | Server page → renders ContactList |
| Create | `src/app/dashboard/contacts/[id]/page.tsx` | Server page → renders ContactDetail |
| Modify | `src/components/pipeline/AddDealModal.tsx` | Add type-ahead contact search + duplicate warning |
| Create | `src/components/contacts/DuplicateWarning.tsx` | Inline banner shown when phone matches existing contact |
| Create | `vitest.config.ts` | Vitest configuration |
| Create | `src/test/setup.ts` | Vitest global setup |
| Create | `src/test/contacts.test.ts` | Unit tests for contact helpers |

---

### Task 0: Test Setup (Vitest)

**Files:**
- Create: `vitest.config.ts`
- Create: `src/test/setup.ts`

- [ ] **Step 1: Install Vitest**

```bash
cd /Users/jameshiguit/BrokerFlow/brokerflow
npm install --save-dev vitest @vitest/coverage-v8 happy-dom
```

Expected: package.json gains vitest devDependency.

- [ ] **Step 2: Create vitest config**

Create `vitest.config.ts`:

```typescript
import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "happy-dom",
    setupFiles: ["src/test/setup.ts"],
    globals: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
```

- [ ] **Step 3: Create setup file**

Create `src/test/setup.ts`:

```typescript
// Global test setup — add mocks here as needed
```

- [ ] **Step 4: Add test script to package.json**

In `package.json`, add to `"scripts"`:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 5: Verify setup works**

```bash
npx vitest run --reporter=verbose
```

Expected: "No test files found" (not an error).

- [ ] **Step 6: Commit**

```bash
git add vitest.config.ts src/test/setup.ts package.json package-lock.json
git commit -m "chore: add Vitest test setup"
```

---

### Task 1: Migration — contacts table

**Files:**
- Create: `supabase/migrations/009_contacts.sql`

> Check `supabase/migrations/` for the highest existing migration number and use the next one. If 009 is taken, use the next available.

- [ ] **Step 1: Write the migration**

Create `supabase/migrations/009_contacts.sql`:

```sql
-- contacts: one row per buyer, private per agent
create table if not exists contacts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users not null,
  full_name   text not null,
  phone       text,
  alt_phone   text,
  email       text,
  occupation  text,
  address     text,
  notes       text,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

create index if not exists contacts_user_id_idx on contacts(user_id);
create index if not exists contacts_phone_idx   on contacts(user_id, phone) where phone is not null;

alter table contacts enable row level security;

create policy "contacts_own" on contacts for all
  using  (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Link existing deals to a contact (nullable — legacy deals still work)
alter table deals add column if not exists contact_id uuid references contacts(id);
create index if not exists deals_contact_id_idx on deals(contact_id);
```

- [ ] **Step 2: Apply migration**

```bash
npx supabase db push
# or if using local dev: npx supabase migration up
```

Expected: "Applied migration 009_contacts.sql"

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/009_contacts.sql
git commit -m "feat(db): add contacts table with RLS and contact_id FK on deals"
```

---

### Task 2: TypeScript types for contacts

**Files:**
- Create: `src/types/contacts.ts`

- [ ] **Step 1: Write the failing test**

Create `src/test/contacts.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { mapContact } from "@/types/contacts";

describe("mapContact", () => {
  it("maps a database row to a Contact", () => {
    const row = {
      id: "abc",
      user_id: "u1",
      full_name: "Maria Santos",
      phone: "+639171234567",
      alt_phone: null,
      email: "maria@example.com",
      occupation: null,
      address: null,
      notes: null,
      created_at: "2026-06-17T00:00:00Z",
      updated_at: "2026-06-17T00:00:00Z",
    };
    const contact = mapContact(row);
    expect(contact.fullName).toBe("Maria Santos");
    expect(contact.phone).toBe("+639171234567");
    expect(contact.email).toBe("maria@example.com");
    expect(contact.id).toBe("abc");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run src/test/contacts.test.ts
```

Expected: FAIL — "mapContact is not a function"

- [ ] **Step 3: Create types file**

Create `src/types/contacts.ts`:

```typescript
export interface Contact {
  id: string;
  userId: string;
  fullName: string;
  phone: string | null;
  altPhone: string | null;
  email: string | null;
  occupation: string | null;
  address: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  deals?: ContactDeal[];
}

export interface ContactDeal {
  id: string;
  stage: string;
  developer: string | null;
  project: string | null;
  updatedAt: string | null;
}

export function mapContact(row: Record<string, unknown>): Contact {
  return {
    id:         row.id as string,
    userId:     row.user_id as string,
    fullName:   row.full_name as string,
    phone:      (row.phone as string | null) ?? null,
    altPhone:   (row.alt_phone as string | null) ?? null,
    email:      (row.email as string | null) ?? null,
    occupation: (row.occupation as string | null) ?? null,
    address:    (row.address as string | null) ?? null,
    notes:      (row.notes as string | null) ?? null,
    createdAt:  row.created_at as string,
    updatedAt:  row.updated_at as string,
    deals:      Array.isArray(row.deals)
      ? (row.deals as Record<string, unknown>[]).map((d) => ({
          id:        d.id as string,
          stage:     d.stage as string,
          developer: (d.developer as string | null) ?? null,
          project:   (d.project as string | null) ?? null,
          updatedAt: (d.updated_at as string | null) ?? null,
        }))
      : undefined,
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run src/test/contacts.test.ts
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/types/contacts.ts src/test/contacts.test.ts
git commit -m "feat: add Contact type and mapContact helper"
```

---

### Task 3: API — GET / PATCH / DELETE /api/contacts/[id]

**Files:**
- Create: `src/app/api/contacts/[id]/route.ts`

The GET+POST on `/api/contacts` already exists. This task adds single-contact operations.

- [ ] **Step 1: Create the route**

Create `src/app/api/contacts/[id]/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

// GET /api/contacts/[id]
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const admin = await createAdminClient();
  const { data, error } = await admin
    .from("contacts")
    .select(`
      id, full_name, phone, alt_phone, email, occupation, address, notes, created_at, updated_at,
      deals(id, stage, developer, project, unit_no, unit_price, updated_at, deleted_at, archived_at)
    `)
    .eq("id", id)
    .eq("user_id", userId)
    .single();

  if (error || !data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(data);
}

// PATCH /api/contacts/[id] — update contact fields
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const allowed = ["full_name", "phone", "alt_phone", "email", "occupation", "address", "notes"];
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };

  for (const key of allowed) {
    if (!(key in body)) continue;
    const v = (body as Record<string, unknown>)[key];
    if (v === null || v === "") { updates[key] = null; continue; }
    if (typeof v !== "string") return NextResponse.json({ error: `${key} must be a string` }, { status: 400 });
    if (v.length > 500) return NextResponse.json({ error: `${key} too long` }, { status: 400 });
    updates[key] = v.trim();
  }

  if ("full_name" in updates && (!updates.full_name || (updates.full_name as string).length === 0)) {
    return NextResponse.json({ error: "full_name cannot be empty" }, { status: 400 });
  }

  const admin = await createAdminClient();
  const { data, error } = await admin
    .from("contacts")
    .update(updates)
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();

  if (error || !data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(data);
}

// DELETE /api/contacts/[id] — delete contact (nulls contact_id on linked deals)
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const admin = await createAdminClient();

  // Null out contact_id on linked deals first (FK constraint)
  await admin.from("deals").update({ contact_id: null }).eq("contact_id", id).eq("user_id", userId);

  const { error } = await admin.from("contacts").delete().eq("id", id).eq("user_id", userId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 2: Test manually**

Start dev server: `npm run dev`

```bash
# Create a contact first (POST /api/contacts already works)
curl -X POST http://localhost:3000/api/contacts \
  -H "Content-Type: application/json" \
  -d '{"full_name":"Test User","phone":"+639171234567"}'
# Copy the returned id, then:
curl http://localhost:3000/api/contacts/<id>
```

Expected: 200 with contact data.

- [ ] **Step 3: Commit**

```bash
git add src/app/api/contacts/[id]/route.ts
git commit -m "feat: add GET/PATCH/DELETE /api/contacts/[id]"
```

---

### Task 4: ContactList component + /dashboard/contacts page

**Files:**
- Create: `src/components/contacts/ContactList.tsx`
- Create: `src/app/dashboard/contacts/page.tsx`

- [ ] **Step 1: Create ContactList component**

Create `src/components/contacts/ContactList.tsx`:

```typescript
"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { type Contact } from "@/types/contacts";

function activeDeals(c: Contact) {
  return (c.deals ?? []).filter((d) => !d.stage?.includes("turned_over")).length;
}

export default function ContactList() {
  const [contacts, setContacts]   = useState<Contact[]>([]);
  const [query, setQuery]         = useState("");
  const [loading, setLoading]     = useState(true);

  const load = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/contacts${q ? `?q=${encodeURIComponent(q)}` : ""}`);
      if (res.ok) setContacts(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(""); }, [load]);

  useEffect(() => {
    const t = setTimeout(() => load(query), 300);
    return () => clearTimeout(t);
  }, [query, load]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-5">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-extrabold text-gray-900 tracking-tight">Contacts</h1>
        <span className="text-xs text-gray-400">{contacts.length} buyer{contacts.length !== 1 ? "s" : ""}</span>
      </div>

      <input
        type="search"
        placeholder="Search name, phone, email…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="w-full mb-4 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50"
      />

      {loading && <p className="text-sm text-gray-400 text-center py-10">Loading…</p>}

      {!loading && contacts.length === 0 && (
        <div className="text-center py-16">
          <p className="text-sm font-medium text-gray-500">No contacts yet</p>
          <p className="text-xs text-gray-400 mt-1">Contacts are created when you add a deal with a buyer.</p>
        </div>
      )}

      <div className="space-y-2">
        {contacts.map((c) => (
          <Link key={c.id} href={`/dashboard/contacts/${c.id}`}
            className="flex items-center justify-between bg-white border border-gray-100 rounded-xl px-4 py-3 hover:border-blue-200 hover:bg-blue-50/30 transition-colors">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-900 truncate">{c.fullName}</p>
              <p className="text-xs text-gray-400 mt-0.5 truncate">
                {[c.phone, c.email].filter(Boolean).join(" · ") || "No contact info"}
              </p>
            </div>
            <div className="shrink-0 ml-3 text-right">
              {activeDeals(c) > 0 && (
                <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full">
                  {activeDeals(c)} deal{activeDeals(c) !== 1 ? "s" : ""}
                </span>
              )}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create the page**

Create `src/app/dashboard/contacts/page.tsx`:

```typescript
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ContactList from "@/components/contacts/ContactList";

export default async function ContactsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/otp");

  return <ContactList />;
}
```

- [ ] **Step 3: Add Contacts to the sidebar nav**

Open `src/components/layout/SideNav.tsx`. Find the nav items array and add:

```typescript
{ href: "/dashboard/contacts", label: "Contacts", icon: "person" },
```

(Match the existing icon format used in SideNav. If it uses SVG paths inline, add the person icon SVG in the same pattern.)

- [ ] **Step 4: Test in browser**

Open `http://localhost:3000/dashboard/contacts`

Expected: Contacts list page loads. Search field works. Each contact links to its detail page.

- [ ] **Step 5: Commit**

```bash
git add src/components/contacts/ContactList.tsx src/app/dashboard/contacts/page.tsx src/components/layout/SideNav.tsx
git commit -m "feat: add contacts list page and nav link"
```

---

### Task 5: ContactDetail component + /dashboard/contacts/[id] page

**Files:**
- Create: `src/components/contacts/ContactDetail.tsx`
- Create: `src/app/dashboard/contacts/[id]/page.tsx`

- [ ] **Step 1: Create ContactDetail component**

Create `src/components/contacts/ContactDetail.tsx`:

```typescript
"use client";

import { useState } from "react";
import Link from "next/link";
import { type Contact } from "@/types/contacts";
import { STAGES } from "@/types/deals";

function formatPhp(centavos: number | null) {
  if (!centavos) return null;
  const n = centavos / 100;
  if (n >= 1_000_000) return `₱${(n / 1_000_000).toFixed(1)}M`;
  return `₱${n.toLocaleString("en-PH")}`;
}

export default function ContactDetail({ initial }: { initial: Contact }) {
  const [contact, setContact] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [form, setForm]       = useState({ fullName: initial.fullName, phone: initial.phone ?? "", email: initial.email ?? "", occupation: initial.occupation ?? "", notes: initial.notes ?? "" });
  const [saving, setSaving]   = useState(false);

  const activeDeals = (contact.deals ?? []).filter((d) => d.stage !== "turned_over");
  const closedDeals = (contact.deals ?? []).filter((d) => d.stage === "turned_over");

  async function saveEdit() {
    setSaving(true);
    const res = await fetch(`/api/contacts/${contact.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name:  form.fullName,
        phone:      form.phone   || null,
        email:      form.email   || null,
        occupation: form.occupation || null,
        notes:      form.notes   || null,
      }),
    });
    if (res.ok) {
      const updated = await res.json();
      setContact((c) => ({ ...c, fullName: updated.full_name, phone: updated.phone, email: updated.email, occupation: updated.occupation, notes: updated.notes }));
      setEditing(false);
    }
    setSaving(false);
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-5 space-y-5">
      {/* Back */}
      <Link href="/dashboard/contacts" className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600">
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
        </svg>
        All Contacts
      </Link>

      {/* Profile card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        {!editing ? (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold text-gray-900">{contact.fullName}</h1>
                {contact.occupation && <p className="text-xs text-gray-400 mt-0.5">{contact.occupation}</p>}
              </div>
              <button onClick={() => setEditing(true)}
                className="text-xs text-gray-400 hover:text-gray-700 border border-gray-200 px-3 py-1.5 rounded-full transition-colors">
                Edit
              </button>
            </div>
            <div className="mt-4 space-y-1.5">
              {contact.phone    && <p className="text-sm text-gray-700"><span className="text-gray-400 text-xs w-16 inline-block">Phone</span>{contact.phone}</p>}
              {contact.altPhone && <p className="text-sm text-gray-700"><span className="text-gray-400 text-xs w-16 inline-block">Alt</span>{contact.altPhone}</p>}
              {contact.email    && <p className="text-sm text-gray-700"><span className="text-gray-400 text-xs w-16 inline-block">Email</span>{contact.email}</p>}
              {contact.address  && <p className="text-sm text-gray-700"><span className="text-gray-400 text-xs w-16 inline-block">Address</span>{contact.address}</p>}
              {contact.notes    && <p className="text-sm text-gray-500 mt-3 pt-3 border-t border-gray-100">{contact.notes}</p>}
            </div>
          </>
        ) : (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-gray-700 mb-1">Edit Contact</h2>
            {[
              { label: "Full Name", key: "fullName", required: true },
              { label: "Phone",     key: "phone" },
              { label: "Email",     key: "email" },
              { label: "Occupation",key: "occupation" },
            ].map(({ label, key, required }) => (
              <div key={key}>
                <label className="block text-xs font-medium text-gray-500 mb-1">{label}{required && " *"}</label>
                <input
                  type="text"
                  value={(form as Record<string, string>)[key]}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            ))}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Notes</label>
              <textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                rows={3} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={saveEdit} disabled={saving || !form.fullName.trim()}
                className="flex-1 bg-blue-600 text-white text-sm font-semibold py-2.5 rounded-xl hover:bg-blue-700 disabled:opacity-50 transition-colors">
                {saving ? "Saving…" : "Save"}
              </button>
              <button onClick={() => setEditing(false)}
                className="px-4 py-2.5 text-sm text-gray-500 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors">
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Active deals */}
      {activeDeals.length > 0 && (
        <section className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <div className="px-5 pt-4 pb-2">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Active Deals ({activeDeals.length})</h2>
          </div>
          <div className="divide-y divide-gray-50">
            {activeDeals.map((d) => (
              <Link key={d.id} href={`/dashboard/deals/${d.id}`}
                className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition-colors">
                <div className="min-w-0">
                  <p className="text-sm text-gray-800 truncate">{[d.developer, d.project].filter(Boolean).join(" · ") || "No project"}</p>
                </div>
                <div className="shrink-0 ml-3 text-right">
                  <p className="text-[10px] font-medium text-blue-600">{STAGES.find((s) => s.id === d.stage)?.label ?? d.stage}</p>
                  {(d as Record<string, unknown>).unit_price && <p className="text-[10px] text-gray-400">{formatPhp((d as Record<string, unknown>).unit_price as number)}</p>}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Closed deals */}
      {closedDeals.length > 0 && (
        <section className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <div className="px-5 pt-4 pb-2">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Turned Over ({closedDeals.length})</h2>
          </div>
          <div className="divide-y divide-gray-50">
            {closedDeals.map((d) => (
              <Link key={d.id} href={`/dashboard/deals/${d.id}`}
                className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition-colors">
                <p className="text-sm text-gray-500 truncate">{[d.developer, d.project].filter(Boolean).join(" · ") || "No project"}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {!activeDeals.length && !closedDeals.length && (
        <p className="text-sm text-gray-400 text-center py-8">No deals linked to this contact yet.</p>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Create the page**

Create `src/app/dashboard/contacts/[id]/page.tsx`:

```typescript
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";
import { mapContact } from "@/types/contacts";
import ContactDetail from "@/components/contacts/ContactDetail";

export default async function ContactDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/otp");

  const userId = await resolveUserId();
  const admin  = await createAdminClient();
  const { data } = await admin
    .from("contacts")
    .select(`
      id, full_name, phone, alt_phone, email, occupation, address, notes, created_at, updated_at,
      deals(id, stage, developer, project, unit_price, updated_at)
    `)
    .eq("id", id)
    .eq("user_id", userId!)
    .single();

  if (!data) notFound();

  return <ContactDetail initial={mapContact(data as Record<string, unknown>)} />;
}
```

- [ ] **Step 3: Test in browser**

Navigate to any contact from the list page. Verify:
- Profile fields display
- Edit form works and saves
- Linked deals are clickable

- [ ] **Step 4: Commit**

```bash
git add src/components/contacts/ContactDetail.tsx src/app/dashboard/contacts/[id]/page.tsx
git commit -m "feat: add contact detail page with inline edit and linked deals"
```

---

### Task 6: AddDealModal — type-ahead contact search + duplicate detection

**Files:**
- Modify: `src/components/pipeline/AddDealModal.tsx`

- [ ] **Step 1: Read current AddDealModal**

Read `src/components/pipeline/AddDealModal.tsx` before editing.

- [ ] **Step 2: Add contact search state and debounced lookup**

Inside AddDealModal, add state and a search function after the existing state declarations:

```typescript
const [contactQuery, setContactQuery]       = useState("");
const [contactResults, setContactResults]   = useState<Array<{id:string;full_name:string;phone:string|null}>>([]);
const [selectedContact, setSelectedContact] = useState<{id:string;full_name:string;phone:string|null} | null>(null);
const [dupWarning, setDupWarning]           = useState<string | null>(null);
const contactSearchRef = useRef<ReturnType<typeof setTimeout> | null>(null);

function handleBuyerNameChange(value: string) {
  setBuyerName(value); // assuming existing field is called buyerName
  setSelectedContact(null);
  if (contactSearchRef.current) clearTimeout(contactSearchRef.current);
  if (value.trim().length < 2) { setContactResults([]); return; }
  contactSearchRef.current = setTimeout(async () => {
    const res = await fetch(`/api/contacts?q=${encodeURIComponent(value)}`);
    if (res.ok) setContactResults(await res.json());
  }, 300);
}

async function handlePhoneBlur(phone: string) {
  if (!phone.trim() || selectedContact) return;
  const res = await fetch(`/api/contacts?q=${encodeURIComponent(phone)}`);
  if (!res.ok) return;
  const matches: Array<{id:string;full_name:string;phone:string|null}> = await res.json();
  const dup = matches.find((c) => c.phone === phone.trim());
  if (dup) setDupWarning(`Possible duplicate — ${dup.full_name} has this number`);
  else setDupWarning(null);
}
```

- [ ] **Step 3: Add type-ahead dropdown and duplicate warning to the JSX**

In the JSX, replace the buyer name input section with:

```tsx
{/* Buyer name with type-ahead */}
<div className="relative">
  <label className="block text-xs font-medium text-gray-600 mb-1">Buyer Name *</label>
  <input
    type="text"
    value={buyerName}
    onChange={(e) => handleBuyerNameChange(e.target.value)}
    placeholder="e.g. Maria Santos"
    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
  />
  {contactResults.length > 0 && !selectedContact && (
    <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg z-50 overflow-hidden">
      {contactResults.slice(0, 5).map((c) => (
        <button
          key={c.id}
          type="button"
          onClick={() => {
            setSelectedContact(c);
            setBuyerName(c.full_name);
            setContactResults([]);
            setDupWarning(null);
          }}
          className="w-full text-left px-3 py-2.5 text-sm hover:bg-blue-50 transition-colors border-b border-gray-50 last:border-0"
        >
          <span className="font-medium text-gray-900">{c.full_name}</span>
          {c.phone && <span className="ml-2 text-xs text-gray-400">{c.phone}</span>}
        </button>
      ))}
    </div>
  )}
  {selectedContact && (
    <p className="text-[11px] text-blue-600 mt-1">✓ Linked to existing contact</p>
  )}
</div>

{/* Duplicate warning */}
{dupWarning && (
  <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5 text-xs text-amber-800">
    ⚠ {dupWarning}
  </div>
)}
```

- [ ] **Step 4: Pass contact_id on form submit**

In the submit handler (find the fetch POST to `/api/deals`), add `contact_id` to the body:

```typescript
body: JSON.stringify({
  // ... existing fields ...
  contact_id: selectedContact?.id ?? undefined,
}),
```

- [ ] **Step 5: Test in browser**

Open AddDealModal. Type a name — existing contacts should appear in dropdown. Select one — "Linked to existing contact" label appears. Enter a phone number that matches an existing contact — duplicate warning appears.

- [ ] **Step 6: Commit**

```bash
git add src/components/pipeline/AddDealModal.tsx
git commit -m "feat: add contact type-ahead and duplicate detection to AddDealModal"
```
