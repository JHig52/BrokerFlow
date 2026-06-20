# Inventory Privacy + Team Features Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make inventory private per agent with an optional team-visible toggle, and add a team feature where any agent can create a team, invite members via a shareable link, and view members' deals and shared inventory.

**Architecture:** A new Supabase migration adds `user_id` + `team_visible` to `inventory` and creates a `team_invites` table. The existing `broker_agent_links` table is reused for owner↔member relationships (no schema change). New API routes at `/api/team/*` handle invite generation, token validation, join, and member management. A new `/dashboard/team` page serves the Team Owner dashboard.

**Tech Stack:** Next.js 16 App Router, TypeScript, Supabase (RLS + admin client), Tailwind CSS 4, `@/lib/auth` (`resolveUserId`), `@/lib/supabase/server` (`createAdminClient`)

## Global Constraints

- No emojis in UI copy or code
- Mobile-first layouts, minimum 390px width
- Currency is PHP (₱), centavos in DB
- All DB writes use `createAdminClient()` (bypasses RLS), all reads enforce ownership in the query itself
- `resolveUserId()` returns `string | null` — always check for null and return 401
- TypeScript strict mode — no `any`, no implicit nulls
- No new npm packages

---

## File Map

**Create:**
- `supabase/migrations/015_inventory_privacy_teams.sql` — schema changes + RLS update
- `src/app/api/team/invite/route.ts` — GET (current invite), POST (generate), DELETE (revoke)
- `src/app/api/team/invite/[token]/route.ts` — GET (validate token, return owner name)
- `src/app/api/team/invite/[token]/join/route.ts` — POST (join team)
- `src/app/api/team/members/route.ts` — GET (list members), DELETE (remove member)
- `src/app/api/team/leave/route.ts` — DELETE (leave team)
- `src/app/team/join/[token]/page.tsx` — public join landing page (server component)
- `src/app/dashboard/team/page.tsx` — team dashboard page (server component, owner only)
- `src/components/team/TeamDashboard.tsx` — client component for team dashboard UI
- `src/components/team/TeamInviteSection.tsx` — client component for invite link management

**Modify:**
- `src/types/inventory.ts` — add `user_id: string`, `team_visible: boolean`
- `src/app/api/inventory/route.ts` — filter GET by user_id + team-visible; set user_id on POST
- `src/app/api/inventory/[id]/route.ts` — enforce `user_id` ownership on PATCH and DELETE
- `src/app/api/inventory/import/route.ts` — set `user_id` on bulk import
- `src/app/dashboard/inventory/page.tsx` — add team_visible toggle per card; fetch team membership
- `src/components/providers/DashboardDataProvider.tsx` — add `isTeamOwner: boolean`, `teamOwnerName: string | null`
- `src/components/layout/SideNav.tsx` — add Team nav item (visible to all)
- `src/components/layout/BottomNav.tsx` — add Team nav item (visible to all)
- `src/app/dashboard/settings/page.tsx` — add team membership section (member status + Leave button)

---

## Task 1: Database Migration

**Files:**
- Create: `supabase/migrations/015_inventory_privacy_teams.sql`

**Interfaces:**
- Produces: `inventory.user_id`, `inventory.team_visible`, `team_invites` table, updated RLS on `inventory`

- [ ] **Step 1: Write the migration file**

```sql
-- 015_inventory_privacy_teams.sql
-- Makes inventory private per agent and adds team invite infrastructure.

-- ── 1. Clear existing inventory (fresh start, no orphaned rows) ───────────────
delete from public.inventory;

-- ── 2. Add ownership + team visibility columns to inventory ───────────────────
alter table public.inventory
  add column if not exists user_id      uuid references public.profiles(id) on delete cascade,
  add column if not exists team_visible boolean not null default false;

-- user_id is required for all new rows — but don't add NOT NULL yet so the
-- migration doesn't fail if any rows somehow survived the DELETE above.
-- A follow-up constraint is safe to add after verifying the table is clean.
alter table public.inventory alter column user_id set not null;

create index if not exists inventory_user_id_idx on public.inventory (user_id);
create index if not exists inventory_team_visible_idx on public.inventory (user_id, team_visible);

-- ── 3. Drop old "all authenticated users can read" RLS policy ─────────────────
drop policy if exists "Authenticated read inventory" on public.inventory;
drop policy if exists "authenticated read inventory" on public.inventory;

-- ── 4. New RLS policies ───────────────────────────────────────────────────────

-- Agents can read/write their own inventory
create policy "owner full access"
  on public.inventory for all
  using  (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Agents can read team-visible inventory from agents they are linked to
-- (as either owner or member in broker_agent_links)
create policy "team member read shared"
  on public.inventory for select
  using (
    team_visible = true
    and (
      -- caller is the Team Owner of the listing's owner
      exists (
        select 1 from public.broker_agent_links
        where broker_user_id = auth.uid()
          and agent_user_id  = inventory.user_id
      )
      or
      -- caller is a member in the same team as the listing's owner
      exists (
        select 1 from public.broker_agent_links l1
        join   public.broker_agent_links l2
          on   l1.broker_user_id = l2.broker_user_id
        where l1.agent_user_id = auth.uid()
          and l2.agent_user_id = inventory.user_id
      )
    )
  );

-- ── 5. team_invites table ─────────────────────────────────────────────────────
create table if not exists public.team_invites (
  id             uuid        primary key default gen_random_uuid(),
  owner_user_id  uuid        not null references public.profiles(id) on delete cascade,
  token          text        not null unique default encode(gen_random_bytes(32), 'hex'),
  expires_at     timestamptz not null default (now() + interval '30 days'),
  created_at     timestamptz not null default now(),
  unique (owner_user_id)  -- one active invite per owner
);

create index if not exists team_invites_token_idx on public.team_invites (token);
create index if not exists team_invites_owner_idx on public.team_invites (owner_user_id);

alter table public.team_invites enable row level security;

-- Owner manages their own invite
create policy "owner manages invite"
  on public.team_invites for all
  using  (owner_user_id = auth.uid())
  with check (owner_user_id = auth.uid());

-- Anyone authenticated can read a token (server validates expiry and membership)
create policy "authenticated token read"
  on public.team_invites for select
  to authenticated
  using (true);
```

- [ ] **Step 2: Apply the migration to Supabase**

Go to Supabase dashboard → SQL Editor → paste the file contents → Run.

Alternatively via CLI if configured:
```bash
supabase db push
```

- [ ] **Step 3: Verify in Supabase**

In Supabase dashboard → Table Editor:
- `inventory` has `user_id` (not null) and `team_visible` (boolean, default false) columns
- `team_invites` table exists with correct columns
- RLS is enabled on both tables

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/015_inventory_privacy_teams.sql
git commit -m "feat: migration 015 — inventory privacy + team_invites table"
```

---

## Task 2: Inventory Type + API Updates

**Files:**
- Modify: `src/types/inventory.ts`
- Modify: `src/app/api/inventory/route.ts`
- Modify: `src/app/api/inventory/[id]/route.ts`
- Modify: `src/app/api/inventory/import/route.ts`

**Interfaces:**
- Produces: `InventoryItem.user_id: string`, `InventoryItem.team_visible: boolean`
- Produces: GET `/api/inventory` returns only owned + team-visible rows
- Produces: POST `/api/inventory` auto-sets `user_id`
- Produces: PATCH/DELETE `/api/inventory/[id]` enforce ownership

- [ ] **Step 1: Update the InventoryItem type**

In `src/types/inventory.ts`, add after the `usage` field:

```typescript
  // ownership + team visibility (migration 015)
  user_id: string;
  team_visible: boolean;
```

- [ ] **Step 2: Update GET /api/inventory to filter by ownership**

Replace the `buildQuery` function in `src/app/api/inventory/route.ts`:

```typescript
// GET /api/inventory?developer=&unit_type=&status=&q=&page=0
// Returns: caller's own inventory + team-visible inventory from linked members.
export async function GET(req: NextRequest) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = req.nextUrl;
  const developer  = searchParams.get("developer");
  const unitType   = searchParams.get("unit_type");
  const status     = searchParams.get("status");
  const q          = searchParams.get("q");
  const page       = Math.max(0, parseInt(searchParams.get("page") ?? "0", 10) || 0);

  const from = page * PAGE_SIZE;
  const to   = from + PAGE_SIZE - 1;

  const admin = await createAdminClient();

  // Fetch IDs of agents this user is linked to as Team Owner
  const { data: memberLinks } = await admin
    .from("broker_agent_links")
    .select("agent_user_id")
    .eq("broker_user_id", userId);
  const memberIds = (memberLinks ?? []).map((l) => l.agent_user_id);

  // Fetch ID of this user's Team Owner (if they are a member)
  const { data: ownerLink } = await admin
    .from("broker_agent_links")
    .select("broker_user_id")
    .eq("agent_user_id", userId)
    .maybeSingle();
  const ownerId = ownerLink?.broker_user_id ?? null;

  // Collect all user_ids whose team_visible inventory this user can see
  const teamVisibleOwners = [
    ...memberIds,
    ...(ownerId ? [ownerId] : []),
  ];

  const buildQuery = (select: string) => {
    let base = admin
      .from("inventory")
      .select(select, { count: "exact" })
      .order("last_updated", { ascending: false })
      .range(from, to);

    // Ownership filter: own rows OR team-visible rows from linked users
    if (teamVisibleOwners.length > 0) {
      base = base.or(
        `user_id.eq.${userId},and(team_visible.eq.true,user_id.in.(${teamVisibleOwners.join(",")}))`
      );
    } else {
      base = base.eq("user_id", userId);
    }

    if (developer) base = base.eq("developer", developer);
    if (unitType)  base = base.eq("unit_type", unitType);
    if (status)    base = base.eq("status", status);
    if (q) {
      const safe = sanitizeSearchTerm(q);
      if (safe) base = base.or(`developer.ilike.%${safe}%,project_name.ilike.%${safe}%`);
    }
    return base;
  };

  const COLUMNS = [
    "id", "developer", "project_name", "unit_type", "floor_level",
    "price", "status", "notes", "photo_urls", "source", "last_updated", "created_at",
    "user_id", "team_visible",
    "property_type", "tower", "unit_area_sqm", "price_per_sqm",
    "turnover_quarter", "turnover_year", "parking_slots", "view", "balcony",
    "lot_area_sqm", "floor_area_sqm", "bedrooms", "bathrooms", "storeys",
    "road_frontage", "corner_lot", "total_floor_area", "num_floors", "usage",
  ].join(", ");

  let { data, count, error } = await buildQuery(COLUMNS);

  if (error?.message?.includes("does not exist")) {
    ({ data, count, error } = await buildQuery(
      "id, developer, project_name, unit_type, floor_level, price, status, notes, source, last_updated, created_at, user_id, team_visible"
    ));
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({
    data:     data ?? [],
    total:    count ?? 0,
    page,
    pageSize: PAGE_SIZE,
    hasMore:  (count ?? 0) > (page + 1) * PAGE_SIZE,
  });
}
```

- [ ] **Step 3: Update POST /api/inventory to set user_id**

In `src/app/api/inventory/route.ts`, update the `tryInsert` call in `POST` to include `user_id`:

```typescript
  const tryInsert = async (insertFields: Record<string, unknown>) =>
    admin2
      .from("inventory")
      .insert({
        ...insertFields,
        user_id:      userId,
        added_by:     userId,
        status:       insertFields.status ?? "available",
        source:       "manual",
        last_updated: new Date().toISOString(),
      })
      .select()
      .single();
```

- [ ] **Step 4: Enforce ownership on PATCH and DELETE**

Replace `src/app/api/inventory/[id]/route.ts` entirely:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";
import { pickInventoryFields } from "@/lib/validate";

type Params = { params: Promise<{ id: string }> };

// PATCH /api/inventory/[id] — update an inventory item (owner only)
export async function PATCH(req: NextRequest, { params }: Params) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const { fields, error: validationError } = pickInventoryFields(body);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const admin = await createAdminClient();

  const tryUpdate = async (updateFields: Record<string, unknown>) =>
    admin
      .from("inventory")
      .update({ ...updateFields, last_updated: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", userId)   // ownership check
      .select()
      .single();

  let { data, error } = await tryUpdate(fields);

  if (error?.message?.includes("does not exist")) {
    const safeFields = { ...fields };
    delete (safeFields as Record<string, unknown>).photo_urls;
    ({ data, error } = await tryUpdate(safeFields));
  }

  if (!data && !error) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

// DELETE /api/inventory/[id] — remove an inventory item (owner only)
export async function DELETE(_req: NextRequest, { params }: Params) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const admin = await createAdminClient();
  const { error } = await admin
    .from("inventory")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);   // ownership check

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return new NextResponse(null, { status: 204 });
}
```

- [ ] **Step 5: Update import route to set user_id**

In `src/app/api/inventory/import/route.ts`, find where rows are inserted and add `user_id: userId` to each row. Read the file first, then add `user_id` to the insert payload the same way as Step 3.

- [ ] **Step 6: Commit**

```bash
git add src/types/inventory.ts \
        src/app/api/inventory/route.ts \
        "src/app/api/inventory/[id]/route.ts" \
        src/app/api/inventory/import/route.ts
git commit -m "feat: inventory ownership — filter by user_id, enforce on writes"
```

---

## Task 3: Inventory UI — Team Visible Toggle

**Files:**
- Modify: `src/app/dashboard/inventory/page.tsx`

**Interfaces:**
- Consumes: `InventoryItem.user_id: string`, `InventoryItem.team_visible: boolean` (from Task 2)
- Produces: toggle button on each card (only for own items, only if in a team)

- [ ] **Step 1: Fetch team membership in inventory page**

At the top of `src/app/dashboard/inventory/page.tsx` (it is a client component, so use `useEffect`), add a fetch for team membership after the existing data fetch:

Find the `useEffect` that fetches inventory and add a parallel fetch:
```typescript
const [isInTeam, setIsInTeam] = useState(false);

useEffect(() => {
  fetch("/api/team/members")
    .then((r) => r.ok ? r.json() : null)
    .then((d) => { if (d && (d.isOwner || d.isMember)) setIsInTeam(true); })
    .catch(() => {});
}, []);
```

- [ ] **Step 2: Add toggleTeamVisible handler**

Inside the inventory page component, add:
```typescript
async function toggleTeamVisible(item: InventoryItem) {
  const res = await fetch(`/api/inventory/${item.id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ team_visible: !item.team_visible }),
  });
  if (res.ok) {
    setItems((prev) =>
      prev.map((i) => i.id === item.id ? { ...i, team_visible: !i.team_visible } : i)
    );
  }
}
```

- [ ] **Step 3: Add toggle button to each card**

In the card rendering section (where each `InventoryItem` is rendered), add after the existing status chip — only for own items when in a team:

```tsx
{isInTeam && item.user_id === /* currentUserId — pass as prop from server */ currentUserId && (
  <button
    onClick={() => toggleTeamVisible(item)}
    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border transition-colors ${
      item.team_visible
        ? "bg-blue-50 border-blue-200 text-blue-700"
        : "bg-gray-50 border-gray-200 text-gray-500"
    }`}
  >
    {item.team_visible ? "Team Visible" : "Private"}
  </button>
)}
```

To get `currentUserId` in the client component, add a `GET /api/profile` fetch or pass it from the server component wrapper. The simplest approach: fetch `/api/user/plan` which returns `userId`, or add a `/api/team/members` response that includes `currentUserId`.

Alternatively — compare `item.user_id` to the session user. Since inventory page is a client component, add:
```typescript
const [currentUserId, setCurrentUserId] = useState<string | null>(null);

useEffect(() => {
  fetch("/api/profile")
    .then((r) => r.ok ? r.json() : null)
    .then((d) => { if (d?.id) setCurrentUserId(d.id); })
    .catch(() => {});
}, []);
```

Check `src/app/api/profile/route.ts` — if it returns `id`, use this. If not, add `id` to its response.

- [ ] **Step 4: Commit**

```bash
git add src/app/dashboard/inventory/page.tsx
git commit -m "feat: inventory team_visible toggle on cards"
```

---

## Task 4: Team API Routes

**Files:**
- Create: `src/app/api/team/invite/route.ts`
- Create: `src/app/api/team/invite/[token]/route.ts`
- Create: `src/app/api/team/invite/[token]/join/route.ts`
- Create: `src/app/api/team/members/route.ts`
- Create: `src/app/api/team/leave/route.ts`

**Interfaces:**
- Produces:
  - `POST /api/team/invite` → `{ token, link, expires_at }`
  - `GET /api/team/invite` → `{ token, link, expires_at } | null`
  - `GET /api/team/invite/[token]` → `{ ownerName: string, expires_at: string } | 404`
  - `POST /api/team/invite/[token]/join` → `{ ok: true }` or error
  - `GET /api/team/members` → `{ isOwner: boolean, isMember: boolean, ownerName: string | null, members: Member[] }`
  - `DELETE /api/team/members/[memberId]` → 204
  - `DELETE /api/team/leave` → 204

- [ ] **Step 1: Create `src/app/api/team/invite/route.ts`**

```typescript
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

const baseUrl = () => process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

// GET — returns current invite or null
export async function GET() {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = await createAdminClient();
  const { data } = await admin
    .from("team_invites")
    .select("token, expires_at, created_at")
    .eq("owner_user_id", userId)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (!data) return NextResponse.json(null);
  return NextResponse.json({ ...data, link: `${baseUrl()}/team/join/${data.token}` });
}

// POST — upsert invite (revoke old, issue new with fresh 30-day expiry)
export async function POST() {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = await createAdminClient();

  await admin.from("profiles").upsert({ id: userId }, { onConflict: "id", ignoreDuplicates: true });

  // Delete any existing invite for this owner, then insert fresh one
  await admin.from("team_invites").delete().eq("owner_user_id", userId);

  const { data, error } = await admin
    .from("team_invites")
    .insert({ owner_user_id: userId })
    .select("token, expires_at, created_at")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "Failed to create invite" }, { status: 500 });
  }

  return NextResponse.json({ ...data, link: `${baseUrl()}/team/join/${data.token}` });
}

// DELETE — revoke invite
export async function DELETE() {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = await createAdminClient();
  await admin.from("team_invites").delete().eq("owner_user_id", userId);
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 2: Create `src/app/api/team/invite/[token]/route.ts`**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

type Params = { params: Promise<{ token: string }> };

// GET — validate token, return owner name + expiry
export async function GET(_req: NextRequest, { params }: Params) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { token } = await params;
  const admin = await createAdminClient();

  const { data: invite } = await admin
    .from("team_invites")
    .select("owner_user_id, expires_at")
    .eq("token", token)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (!invite) return NextResponse.json({ error: "Invalid or expired link" }, { status: 404 });

  const { data: profile } = await admin
    .from("profiles")
    .select("full_name")
    .eq("id", invite.owner_user_id)
    .maybeSingle();

  return NextResponse.json({
    ownerName:  profile?.full_name ?? "An agent",
    expires_at: invite.expires_at,
  });
}
```

- [ ] **Step 3: Create `src/app/api/team/invite/[token]/join/route.ts`**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

type Params = { params: Promise<{ token: string }> };

// POST — join a team via invite token
export async function POST(_req: NextRequest, { params }: Params) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { token } = await params;
  const admin = await createAdminClient();

  // Validate token
  const { data: invite } = await admin
    .from("team_invites")
    .select("owner_user_id")
    .eq("token", token)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (!invite) return NextResponse.json({ error: "Invalid or expired link" }, { status: 404 });

  // Prevent owner joining their own team
  if (invite.owner_user_id === userId) {
    return NextResponse.json({ error: "You cannot join your own team" }, { status: 400 });
  }

  // One team at a time: remove from any existing team first
  const { data: existingLink } = await admin
    .from("broker_agent_links")
    .select("broker_user_id")
    .eq("agent_user_id", userId)
    .maybeSingle();

  if (existingLink) {
    // Flip team_visible inventory to private before leaving old team
    await admin
      .from("inventory")
      .update({ team_visible: false })
      .eq("user_id", userId);

    await admin
      .from("broker_agent_links")
      .delete()
      .eq("agent_user_id", userId)
      .eq("broker_user_id", existingLink.broker_user_id);
  }

  // Join new team
  const { error } = await admin
    .from("broker_agent_links")
    .insert({ broker_user_id: invite.owner_user_id, agent_user_id: userId });

  if (error) {
    // Unique constraint hit = already a member
    if (error.code === "23505") return NextResponse.json({ ok: true });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 4: Create `src/app/api/team/members/route.ts`**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

// GET — returns team context for the current user
// Response: { isOwner, isMember, ownerName, members }
export async function GET() {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = await createAdminClient();

  // Check if user is a Team Owner (has members)
  const { data: memberLinks } = await admin
    .from("broker_agent_links")
    .select("agent_user_id, created_at")
    .eq("broker_user_id", userId)
    .order("created_at", { ascending: false });

  const isOwner = (memberLinks?.length ?? 0) > 0;

  // Check if user is a member of someone else's team
  const { data: ownerLink } = await admin
    .from("broker_agent_links")
    .select("broker_user_id")
    .eq("agent_user_id", userId)
    .maybeSingle();

  let ownerName: string | null = null;
  if (ownerLink) {
    const { data: ownerProfile } = await admin
      .from("profiles")
      .select("full_name")
      .eq("id", ownerLink.broker_user_id)
      .maybeSingle();
    ownerName = ownerProfile?.full_name ?? "Your team owner";
  }

  // Fetch member profiles if owner
  let members: { id: string; full_name: string; joined_at: string; active_deals: number }[] = [];
  if (isOwner && memberLinks) {
    const memberIds = memberLinks.map((l) => l.agent_user_id);

    const [profilesResult, dealsResult] = await Promise.all([
      admin.from("profiles").select("id, full_name").in("id", memberIds),
      admin.from("deals").select("id, user_id, stage").in("user_id", memberIds)
        .neq("stage", "turned_over").is("deleted_at", null).is("archived_at", null),
    ]);

    const profileMap = new Map((profilesResult.data ?? []).map((p) => [p.id, p.full_name]));
    const dealCountMap = new Map<string, number>();
    for (const d of dealsResult.data ?? []) {
      dealCountMap.set(d.user_id, (dealCountMap.get(d.user_id) ?? 0) + 1);
    }

    members = memberLinks.map((l) => ({
      id:           l.agent_user_id,
      full_name:    profileMap.get(l.agent_user_id) ?? "Agent",
      joined_at:    l.created_at,
      active_deals: dealCountMap.get(l.agent_user_id) ?? 0,
    }));
  }

  return NextResponse.json({
    isOwner,
    isMember:  !!ownerLink,
    ownerName,
    members,
  });
}

// DELETE /api/team/members?memberId=xxx — owner removes a member
export async function DELETE(req: NextRequest) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const memberId = req.nextUrl.searchParams.get("memberId");
  if (!memberId) return NextResponse.json({ error: "memberId required" }, { status: 400 });

  const admin = await createAdminClient();

  // Verify caller is the owner of this member's link
  const { data: link } = await admin
    .from("broker_agent_links")
    .select("id")
    .eq("broker_user_id", userId)
    .eq("agent_user_id", memberId)
    .maybeSingle();

  if (!link) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Flip member's team_visible inventory to private
  await admin.from("inventory").update({ team_visible: false }).eq("user_id", memberId);

  // Delete the link
  await admin.from("broker_agent_links").delete().eq("id", link.id);

  return new NextResponse(null, { status: 204 });
}
```

- [ ] **Step 5: Create `src/app/api/team/leave/route.ts`**

```typescript
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

// DELETE — leave current team
export async function DELETE() {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = await createAdminClient();

  // Flip team_visible inventory to private
  await admin.from("inventory").update({ team_visible: false }).eq("user_id", userId);

  // Delete the membership link
  await admin.from("broker_agent_links").delete().eq("agent_user_id", userId);

  return new NextResponse(null, { status: 204 });
}
```

- [ ] **Step 6: Commit**

```bash
git add src/app/api/team/
git commit -m "feat: team API routes — invite, join, members, leave"
```

---

## Task 5: Join Page

**Files:**
- Create: `src/app/team/join/[token]/page.tsx`

**Interfaces:**
- Consumes: `GET /api/team/invite/[token]` → `{ ownerName, expires_at }`
- Consumes: `POST /api/team/invite/[token]/join` → `{ ok: true }`

- [ ] **Step 1: Create the join page**

```typescript
// src/app/team/join/[token]/page.tsx
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import JoinTeamClient from "./JoinTeamClient";

export default async function JoinTeamPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  // Redirect to login if not authenticated, preserving the join URL
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/auth/otp?redirect=/team/join/${token}`);
  }

  return <JoinTeamClient token={token} />;
}
```

- [ ] **Step 2: Create the client component**

Create `src/app/team/join/[token]/JoinTeamClient.tsx`:

```typescript
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface TokenInfo {
  ownerName: string;
  expires_at: string;
}

export default function JoinTeamClient({ token }: { token: string }) {
  const router = useRouter();
  const [info, setInfo]       = useState<TokenInfo | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [joining, setJoining] = useState(false);
  const [joined, setJoined]   = useState(false);
  const [error, setError]     = useState("");

  useEffect(() => {
    fetch(`/api/team/invite/${token}`)
      .then((r) => {
        if (!r.ok) { setInvalid(true); return null; }
        return r.json();
      })
      .then((d) => { if (d) setInfo(d); })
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
              <p className="text-sm text-gray-500">Ask your team owner to generate a new invite link.</p>
            </>
          )}

          {!invalid && !info && (
            <p className="text-sm text-gray-400">Checking invite link...</p>
          )}

          {info && !joined && (
            <>
              <h1 className="text-lg font-bold text-gray-900">Join {info.ownerName}&apos;s team</h1>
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
```

- [ ] **Step 3: Commit**

```bash
git add src/app/team/
git commit -m "feat: team join page at /team/join/[token]"
```

---

## Task 6: Team Dashboard

**Files:**
- Create: `src/app/dashboard/team/page.tsx`
- Create: `src/components/team/TeamDashboard.tsx`
- Create: `src/components/team/TeamInviteSection.tsx`

**Interfaces:**
- Consumes: `GET /api/team/members` → `{ isOwner, isMember, ownerName, members }`
- Consumes: `GET /api/team/invite` → `{ token, link, expires_at } | null`
- Consumes: `POST /api/team/invite` → `{ token, link, expires_at }`
- Consumes: `DELETE /api/team/members?memberId=` → 204

- [ ] **Step 1: Create the page**

```typescript
// src/app/dashboard/team/page.tsx
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import TeamDashboard from "@/components/team/TeamDashboard";

export default async function TeamPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/otp");
  return <TeamDashboard />;
}
```

- [ ] **Step 2: Create `src/components/team/TeamInviteSection.tsx`**

```typescript
"use client";

import { useState, useEffect } from "react";

interface Invite {
  token:      string;
  link:       string;
  expires_at: string;
}

function daysUntil(iso: string) {
  const diff = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / 86400000));
}

export default function TeamInviteSection() {
  const [invite,     setInvite]     = useState<Invite | null>(null);
  const [loading,    setLoading]    = useState(true);
  const [generating, setGenerating] = useState(false);
  const [copied,     setCopied]     = useState(false);
  const [error,      setError]      = useState("");

  useEffect(() => {
    fetch("/api/team/invite")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => { setInvite(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  async function generate() {
    setGenerating(true);
    setError("");
    try {
      const res = await fetch("/api/team/invite", { method: "POST" });
      const d   = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Failed to generate link");
      setInvite(d);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setGenerating(false);
    }
  }

  function copyLink() {
    if (!invite) return;
    navigator.clipboard.writeText(invite.link).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  if (loading) return <div className="h-20 bg-gray-50 rounded-xl animate-pulse" />;

  return (
    <div className="space-y-3">
      {error && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}

      {invite ? (
        <div className="space-y-3">
          <div className="flex items-stretch gap-2">
            <div className="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 min-w-0">
              <p className="text-xs text-gray-500 mb-0.5">Invite link</p>
              <p className="text-xs font-mono text-gray-800 truncate">{invite.link}</p>
            </div>
            <button
              onClick={copyLink}
              className={`flex-shrink-0 px-3 rounded-lg border text-xs font-medium transition-all active:scale-95 ${
                copied
                  ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                  : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50"
              }`}
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <p className="text-xs text-gray-400">Expires in {daysUntil(invite.expires_at)} days</p>
          <button
            onClick={generate}
            disabled={generating}
            className="text-xs text-gray-500 hover:text-gray-700 underline underline-offset-2 disabled:opacity-50"
          >
            {generating ? "Regenerating..." : "Regenerate link"}
          </button>
        </div>
      ) : (
        <div className="text-center py-4">
          <p className="text-xs text-gray-500 mb-3">
            Generate a link to invite agents to your team.
          </p>
          <button
            onClick={generate}
            disabled={generating}
            className="inline-flex items-center gap-2 bg-blue-600 text-white text-sm font-medium px-4 py-2.5 rounded-lg hover:bg-blue-700 active:scale-95 transition-all disabled:opacity-50"
          >
            {generating ? "Generating..." : "Generate Invite Link"}
          </button>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Create `src/components/team/TeamDashboard.tsx`**

```typescript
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
  return new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
}

export default function TeamDashboard() {
  const [data,    setData]    = useState<TeamData | null>(null);
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/team/members")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  async function removeMember(memberId: string) {
    setRemoving(memberId);
    await fetch(`/api/team/members?memberId=${memberId}`, { method: "DELETE" });
    setData((prev) => prev
      ? { ...prev, members: prev.members.filter((m) => m.id !== memberId) }
      : prev
    );
    setRemoving(null);
  }

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-3">
        {[1, 2].map((i) => <div key={i} className="h-20 bg-gray-100 rounded-2xl animate-pulse" />)}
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

        {/* Invite section — always shown so any agent can start a team */}
        <section className="bg-white rounded-2xl border border-gray-100 p-5">
          <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4">Invite Members</h2>
          <TeamInviteSection />
        </section>

        {/* Member list — only shown if owner has members */}
        {data?.isOwner && data.members.length > 0 && (
          <section className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <div className="px-5 pt-4 pb-2">
              <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">
                Members ({data.members.length})
              </h2>
            </div>
            <div className="divide-y divide-gray-50">
              {data.members.map((m) => (
                <div key={m.id} className="flex items-center justify-between px-5 py-3.5">
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{m.full_name}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {m.active_deals} active deal{m.active_deals !== 1 ? "s" : ""} · Joined {formatDate(m.joined_at)}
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

        {/* Empty state for owner with no members yet */}
        {data?.isOwner && data.members.length === 0 && (
          <p className="text-center text-sm text-gray-400 py-4">
            No members yet. Share the invite link above to add agents to your team.
          </p>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add src/app/dashboard/team/ src/components/team/
git commit -m "feat: team dashboard + invite section component"
```

---

## Task 7: Navigation + Settings Updates

**Files:**
- Modify: `src/components/layout/SideNav.tsx`
- Modify: `src/components/layout/BottomNav.tsx`
- Modify: `src/app/dashboard/settings/page.tsx`

**Interfaces:**
- Consumes: `/dashboard/team` page (Task 6)

- [ ] **Step 1: Add Team to SideNav**

In `src/components/layout/SideNav.tsx`, add this nav item after the Inventory item (before the Follow-ups button):

```tsx
<NavItem href="/dashboard/team" active={pathname.startsWith("/dashboard/team")} icon={
  <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={pathname.startsWith("/dashboard/team") ? 2.5 : 1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
  </svg>
}>
  Team
</NavItem>
```

Also add `const onTeam = pathname.startsWith("/dashboard/team");` to the existing pathname checks.

- [ ] **Step 2: Add Team to BottomNav**

Open `src/components/layout/BottomNav.tsx`. Find where nav items are defined and add a Team item using the same icon as Step 1, linking to `/dashboard/team`. Follow the exact same pattern as the other items in that file.

- [ ] **Step 3: Add team membership section to Settings**

In `src/app/dashboard/settings/page.tsx`, add a new helper function and section:

Add after `getBrokerLinkCount`:
```typescript
async function getTeamMembership(userId: string): Promise<{ isMember: boolean; ownerName: string | null }> {
  const admin = await createAdminClient();
  const { data } = await admin
    .from("broker_agent_links")
    .select("broker_user_id")
    .eq("agent_user_id", userId)
    .maybeSingle();

  if (!data) return { isMember: false, ownerName: null };

  const { data: profile } = await admin
    .from("profiles")
    .select("full_name")
    .eq("id", data.broker_user_id)
    .maybeSingle();

  return { isMember: true, ownerName: profile?.full_name ?? "Your team owner" };
}
```

Add `getTeamMembership(userId)` to the `Promise.all` in `SettingsPage` and render this section when `isMember` is true:

```tsx
{teamMembership.isMember && (
  <section className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
    <div className="px-5 py-4">
      <p className="text-[10px] font-bold tracking-[0.15em] uppercase text-gray-400 mb-3">Team</p>
      <p className="text-sm text-gray-700 mb-1">
        You are a member of <span className="font-semibold">{teamMembership.ownerName}&apos;s</span> team.
      </p>
      <p className="text-xs text-gray-400 mb-4">
        Your deals and contacts remain private. You can share inventory listings with this team from the Inventory page.
      </p>
      <LeaveTeamButton />
    </div>
  </section>
)}
```

- [ ] **Step 4: Create LeaveTeamButton client component**

Create `src/components/settings/LeaveTeamButton.tsx`:

```typescript
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LeaveTeamButton() {
  const router = useRouter();
  const [leaving,  setLeaving]  = useState(false);
  const [confirm,  setConfirm]  = useState(false);
  const [error,    setError]    = useState("");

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
      <p className="text-xs text-gray-500">Your shared inventory will go back to private. Are you sure?</p>
      <div className="flex gap-2">
        <button
          onClick={handleLeave}
          disabled={leaving}
          className="text-sm text-white bg-red-500 hover:bg-red-600 rounded-lg px-3 py-1.5 font-medium disabled:opacity-50"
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
```

Import it in `src/app/dashboard/settings/page.tsx`:
```typescript
import LeaveTeamButton from "@/components/settings/LeaveTeamButton";
```

- [ ] **Step 5: Commit**

```bash
git add src/components/layout/SideNav.tsx \
        src/components/layout/BottomNav.tsx \
        src/app/dashboard/settings/page.tsx \
        src/components/settings/LeaveTeamButton.tsx
git commit -m "feat: team nav item + team membership section in settings"
```

---

## Task 8: Build Verification + Deploy

**Files:** none

- [ ] **Step 1: Run TypeScript check**

```bash
cd /Users/jameshiguit/BrokerFlow/brokerflow
npx tsc --noEmit
```
Expected: no output (clean).

- [ ] **Step 2: Run lint**

```bash
npm run lint
```
Expected: `0 errors`.

- [ ] **Step 3: Run build**

```bash
npm run build
```
Expected: all routes compile, exit 0.

- [ ] **Step 4: Deploy**

```bash
vercel --prod
```

- [ ] **Step 5: Smoke test on live URL**

1. Log in as Agent A → go to Inventory → add a listing → confirm it is Private by default
2. Go to Team → generate invite link → copy it
3. Log in as Agent B → visit the invite link → join team
4. As Agent A → go to Team → confirm Agent B appears in members list
5. As Agent A → go to Inventory → toggle a listing to Team Visible
6. As Agent B → go to Inventory → confirm Agent A's listing appears read-only (no edit/delete buttons)
7. As Agent B → Settings → Leave team → confirm listing disappears from Agent B's inventory

- [ ] **Step 6: Final commit**

```bash
git add -A
git commit -m "feat: inventory privacy + team features — complete"
```
