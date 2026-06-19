# BrokerFlow PH — Build Guide for Claude Code

## What We're Building
A mobile-first pipeline and operations tool for independent Philippine real estate agents. 
Agents manage leads across multiple developers, track buyer documents, calculate commissions, 
and get follow-up reminders — all in one place.

## Tech Stack
- **Framework:** Next.js 16 (App Router) + TypeScript
- **Mobile:** Expo (React Native) — build after web is stable
- **Database + Auth:** Supabase (phone OTP, RLS, real-time)
- **Payments:** PayMongo (GCash, cards, Maya)
- **Notifications:** Supabase Edge Functions + Expo Push
- **Styling:** Tailwind CSS
- **PDF Parsing:** Make.com + Google Document AI (external, no code needed)

## Rules
- Always check the current phase before adding new features
- Build one phase fully before starting the next
- Every screen must work with placeholder data before wiring to Supabase
- Commission data is private — never sync to other users unless agent explicitly exports
- Mobile-first layouts — design for 390px width minimum
- Philippine context: phone numbers use +63 prefix, currency is ₱ (PHP)

---

## Current Status
Phases 1–6 built (auth, payments, pipeline, deal detail, follow-ups, inventory, billing, broker views).
Remaining from Phase 1: end-to-end test of login → pay → dashboard unlocks.
Run `supabase/migrations/007_webhooks_per_deal.sql` (webhook idempotency + per-deal charge tracking)
and set `PAYMONGO_WEBHOOK_SECRET` — the webhook now rejects unsigned events outside development.

---

## Phase 1 — Foundation (Complete the Shell)
**Goal:** Real auth and payments working end to end.

### Tasks
- [x] Wire Supabase phone OTP to `/auth/otp` and `/auth/verify`
- [x] Create Supabase tables: `users`, `subscriptions`, `deals`, `documents`, `activities`
- [x] Add RLS policies: users can only read/write their own data
- [x] Wire PayMongo checkout to plan selection page
- [x] Create `/api/webhooks/paymongo` to receive payment events
- [x] On successful payment: update `subscriptions` table in Supabase
- [x] Gate `/dashboard` behind active subscription check
- [ ] Test full loop: login → pay → dashboard unlocks

### Supabase Schema
**Source of truth: `supabase/migrations/*.sql`** — do not trust prose schemas; they drift.
Key facts as implemented (they differ from earlier drafts of this doc):

- `deals` uses `buyer_name` / `buyer_phone` (NOT `client_name`), `project` + `unit_no` (NOT `property_name`), and `unit_price` **bigint in centavos** (NOT `price numeric`).
- The reservation stage id is `reservation_fee_paid` (NOT `reservation_paid`).
- Plan ids: `solo_monthly`, `solo_yearly`, `per_deal`, `team`, `brokerage` (see `src/types/plans.ts`).
- Subscription statuses: `pending | active | paused | cancelled | failed`.
- Document checkboxes live in `deals.checked_docs text[]` (no `documents` table); activity lives in `deal_activity` (NOT `activities`).
- Money is always integer centavos end to end.
- Other tables: `profiles`, `inventory` (shared read across all authenticated users), `broker_invites`, `broker_agent_links`, `webhook_events`, `deal_charges`.

---

## Phase 2 — Pipeline Board
**Goal:** Working Kanban board that agents use daily.

### Tasks
- [x] Build `/dashboard/pipeline` — Kanban board with 8 columns (stages above)
- [x] Each card shows: client name, developer, days in current stage, last activity
- [x] Drag cards between columns → updates `stage` and `last_stage_change` in Supabase
- [x] "Add Deal" button → modal with: client name, phone, developer, unit, price, financing type
- [x] Filter bar: by developer, by stage
- [x] Empty state with clear CTA when no deals exist
- [x] Offline: cache pipeline in localStorage, sync on reconnect

### Prompt to use
```
Build the Pipeline Board at /dashboard/pipeline. Kanban with these 
exact columns: New Lead, Site Visit Scheduled, Site Visit Done, 
Reservation Fee Paid, CTS Signed, Loan/Financing, RFO, Turned Over. 
Cards are draggable between columns using @hello-pangea/dnd. 
Each card shows client name, developer, and days in stage. 
Drag updates the deal stage in Supabase in real time. 
Add Deal button opens a modal form that inserts a new row into the deals table.
```

---

## Phase 3 — Deal Detail
**Goal:** Full deal view with documents and commission calculator.

### Tasks
- [x] Build `/dashboard/deals/[id]`
- [x] Show: client info, property info, current stage, activity log
- [x] Document checklist — items vary by financing type:
  - Bank loan: 2 valid IDs, TIN, COE, payslips (3 months), bank statements
  - In-house: 2 valid IDs, TIN, proof of billing
  - Pag-IBIG: 2 valid IDs, TIN, HDMF number, COE, payslips
- [x] Checkboxes save to `documents` table per deal
- [x] Commission calculator (private, local only):
  - Inputs: unit price, developer rate (%), co-broking split (%), VAT toggle
  - Output: agent take-home, co-broker share, net after tax
  - Export as PDF summary (optional, agent-triggered only)
- [x] Activity log: text input → saves to `activities` table

### Prompt to use
```
Build the Deal Detail page at /dashboard/deals/[id]. 
Pull deal data from Supabase. Show client info, property details, 
and current stage. Add a document checklist that loads different 
items based on the deal's financing_type field. Checkboxes update 
the documents table in Supabase. Add a private commission calculator 
below — inputs are unit price, developer commission rate, co-broker 
split percentage, and a VAT toggle. Show take-home amounts. 
This data stays local, never synced. Add an activity log at the bottom.
```

---

## Phase 4 — Follow-Up Reminders
**Goal:** Agents never miss a follow-up.

### Tasks
- [x] Supabase Edge Function runs daily at 8am Philippine time (UTC+8)
- [x] Query: deals where `last_stage_change` is older than 3 days and stage is not `turned_over`
- [x] Send push notification via Expo Push API: "You haven't updated [client name] in X days"
- [x] In-app notification bell showing pending follow-ups
- [x] Agent can snooze a reminder per deal

### Prompt to use
```
Create a Supabase Edge Function called check-followups that runs 
on a cron schedule daily at 00:00 UTC (8am Manila time). 
It queries deals where last_stage_change is more than 3 days ago 
and stage is not turned_over. For each result, send a push 
notification using Expo Push API to the agent's device token. 
Store device tokens in the profiles table.
```

---

## Phase 5 — Developer Inventory Feed
**Goal:** Agents can search available units without leaving the app.

### Tasks
- [x] Create `inventory` table in Supabase:
  ```sql
  create table inventory (
    id uuid primary key default gen_random_uuid(),
    developer text,
    project_name text,
    unit_type text,
    floor_level text,
    price numeric,
    status text default 'available',
    last_updated timestamptz default now()
  );
  ```
- [x] Build `/dashboard/inventory` — searchable list filtered by developer, unit type, price range
- [x] Items older than 7 days show a "⚠ May be outdated" badge
- [x] Manual entry form for agents to add units themselves
- [ ] External: configure Make.com to receive emails → parse PDF → write to this table (no code needed in app)

---

## Phase 6 — Billing Management
**Goal:** Agents can manage their own subscription.

### Tasks
- [x] `/dashboard/settings/billing` — show current plan, next billing date
- [x] Upgrade/downgrade plan → new PayMongo payment intent
- [x] Pause subscription (up to 2 months) → set status to `paused`, store resume date
- [x] Cancel → set status to `cancelled`, access until `current_period_end`
- [x] Per-deal plan: trigger ₱199 charge when agent marks a deal as `turned_over`

---

## Phase 7 — Team Features
**Goal:** Brokerage owners get visibility without agents being forced to upgrade.

### Tasks
- [x] "Invite my broker" button → generates a read-only link with 30-day expiry
- [x] Broker read-only view: all agents' pipelines, deal counts per stage, commission totals
- [x] Team plan upgrade from within broker view
- [x] On upgrade: all linked agents' data consolidates under one team account

---

## Phase 8 — Launch Prep
- [ ] Test on real Android device via Expo Go
- [ ] Fix all mobile layout issues (buttons too small, text overflow)
- [x] Add loading states and error messages everywhere
- [x] Write Privacy Policy and Terms of Service pages
- [ ] Connect custom domain
- [ ] Switch PayMongo from test mode to live mode
- [ ] Set up error monitoring (Sentry free tier)
- [ ] Deploy to Vercel

---

---

## Phase 9 — Client Intelligence & CRM Layer
**Goal:** Graduate from pipeline tracker to a tool agents can't work without. Every weak point identified vs. the current market gets addressed here. The north star: the agent's entire relationship with a buyer lives in one place.

### 9A — Contact Layer (Buyer Profiles)
Right now every deal is an island. A buyer can appear in two deals with no connection.

**Schema additions:**
```sql
create table contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  full_name text not null,
  phone text,
  alt_phone text,
  email text,
  occupation text,
  address text,
  notes text,
  created_at timestamptz default now()
);

-- Link existing deals to contacts (nullable — legacy deals without a contact still work)
alter table deals add column contact_id uuid references contacts(id);

create index on contacts(user_id);
create index on deals(contact_id);
```

**Tasks:**
- [ ] Create `contacts` table and `contact_id` FK on `deals`
- [ ] Build `/dashboard/contacts` — searchable list of all buyers, sorted by most-recently-active deal
- [ ] Contact detail page `/dashboard/contacts/[id]` — shows all deals linked to this buyer across all developers, total commission earned from them, timeline of interactions
- [ ] On "Add Deal" modal: type-ahead search existing contacts by name/phone; if found, auto-fill buyer fields and link `contact_id`; if not found, create contact on deal creation
- [ ] Duplicate detection: when saving a buyer phone number already in contacts, show a warning banner "Possible duplicate — Pedro Ocampo has the same number"
- [ ] Migrate existing `buyer_name / buyer_phone / buyer_email` etc. from deals into contacts on first load (lazy migration, not a data script)
- [ ] RLS: contacts are private per `user_id`

### 9B — Communication Log & Next Action
The follow-up drawer shows *who* to call. This makes the app help agents *actually do it*.

**Schema additions:**
```sql
create type interaction_type as enum ('call', 'message', 'site_visit', 'email', 'meeting', 'note');

create table interactions (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid references deals(id) on delete cascade not null,
  user_id uuid references auth.users not null,
  type interaction_type not null,
  summary text,                  -- what happened / what was said
  next_action text,              -- what the agent plans to do next
  next_action_date date,         -- when
  created_at timestamptz default now()
);

create index on interactions(deal_id);
create index on interactions(next_action_date) where next_action_date is not null;
```

**Tasks:**
- [ ] Replace the current free-text activity log with a structured interaction log in the Activity tab
- [ ] Log entry form: type selector (Call / Message / Visit / Email / Meeting / Note) + summary textarea + optional "Next action" text + optional date picker
- [ ] Each log entry renders as a timeline row: icon for type, summary, next action pill if set
- [ ] Follow-ups drawer: pull from `next_action_date` (not just `last_stage_change`) — agents who set a next action date see it here first; stale deals are the fallback
- [ ] Deal card on pipeline board: show next action badge if one is due today or overdue (small orange dot)
- [ ] "Quick log" from the follow-ups drawer — tap a deal name → bottom sheet with just the log form (type + summary + next action), closes and refreshes without navigating away

### 9C — Document Tracker Upgrade
The current checklist tells agents *what* is needed. This tells them *what's still missing* and *whose fault it is*.

**Schema additions:**
```sql
-- Replace the current checked_docs text[] with per-item status rows
create type doc_status as enum ('not_requested', 'requested', 'received', 'rejected', 'expired');

create table deal_documents (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid references deals(id) on delete cascade not null,
  doc_key text not null,         -- e.g. 'valid_id_1', 'tin', 'payslip_1'
  label text not null,           -- human readable
  status doc_status default 'not_requested',
  received_at timestamptz,
  expires_at date,               -- for IDs, medical certs etc.
  notes text,
  updated_at timestamptz default now(),
  unique(deal_id, doc_key)
);
```

**Tasks:**
- [ ] Migrate Docs tab from `checked_docs text[]` to `deal_documents` rows (on first open of Docs tab, seed rows for the deal's financing type if none exist)
- [ ] Each document row shows: label, status chip (Not Requested / Requested / Received / Rejected / Expired), tap to cycle status
- [ ] "Requested" status: show a date — when was it asked for
- [ ] "Expired" status: show expiry date with red indicator (common for IDs with 5-year validity)
- [ ] Docs tab header shows progress: "4 of 7 received" — the number agents actually care about
- [ ] Filter: "Missing only" toggle — hides received docs so agent sees only what's still pending
- [ ] Keep backward compat: `checked_docs` column stays on `deals` but is no longer the source of truth once `deal_documents` rows exist

### 9D — Commission Calculator Fixes
Two specific gaps that make the current calculator produce wrong numbers for many agents.

**Tasks:**
- [ ] Add BIR creditable withholding tax (CWT) input — default 10% for brokers/agents, but some developers use 5%. This is deducted from gross commission before VAT calculation.
  - New toggle: "Developer withholds CWT" — if on, show rate input (default 10%)
  - Calculation order: `gross → minus co-broker → minus CWT → minus VAT (if applicable) = net`
  - Export PDF: show CWT line separately so agent can file it for tax credits
- [ ] Add a "Developer preset" system — agent can save developer name + default rate + CWT rate. Next time they calculate for that developer, one tap fills the rates. Store in `localStorage` (never synced — commission data stays private).
- [ ] Show the effective tax rate as a summary line: "₱X total deductions (Y%)" so agents immediately understand their real net.

### 9E — Inventory Import
Manual entry means stale data. This makes the inventory tab actually useful.

**Tasks:**
- [ ] CSV import: button on `/dashboard/inventory` → file picker → parse CSV with headers `developer, project_name, unit_type, floor_level, price, status` → preview table → confirm import → upsert rows (match on `developer + project_name + unit_type + floor_level`, update price/status if exists)
- [ ] Each imported batch tagged with `import_source text` and `imported_at timestamptz` — shown in the UI so agents know when data came from
- [ ] "Stale" threshold: items not updated in 7 days show ⚠ badge (already exists) — add a "Mark all as verified today" button for when the agent has confirmed prices are current without re-importing
- [ ] Share inventory item: tap a unit → share sheet pre-filled with "Unit available: [project] [unit_type] [floor] — ₱[price] — via BrokerFlow" — one tap to Viber/Messenger
- [ ] External (no app code): Make.com workflow — receive email from developer → extract PDF attachment → parse with Google Document AI → POST to `/api/inventory/import` endpoint (create this endpoint to accept JSON array of units, same schema as CSV import)

### 9F — Monetization Fix
The current model gates features before agents see value. This flips it.

**Tasks:**
- [ ] Free tier: unlimited deals, unlimited pipeline, full commission calculator (including new CWT) — remove all feature gates on core workflow
- [ ] Solo plan unlocks: contact layer (9A), interaction log (9B), document tracker upgrade (9C), inventory CSV import (9E), broker invite link
- [ ] Per-deal charge (₱199) fires at `turned_over` — keep this, it's the right moment. BUT: show a "You've earned ~₱[commission] on this deal" message alongside the charge prompt so the fee feels proportionate, not punitive.
- [ ] Add an annual plan option with 2 months free — monthly churn is too easy; annual commitment changes the retention math entirely.
- [ ] Remove the current `/checkout?plan=solo_monthly` gate from the commission calculator — the calculator is a core trust-builder, not a premium feature.

---

## Phase 10 — Owned Communication (Stretch)
**Goal:** The agent's relationship with the buyer lives entirely in BrokerFlow. This is the moat.

This phase is explicitly post-beta. Do not start until Phase 9 is complete and agents are using the interaction log daily.

- [ ] In-app Viber/SMS send via Semaphore API (PH SMS gateway) — agent taps "Message" on a deal and sends directly, auto-logged as an interaction
- [ ] Message templates: pre-written follow-up scripts for each stage (e.g. "Hi [name], just checking in on your interest in [project]...") — agent edits and sends, template usage tracked so they can see what converts
- [ ] Email delivery receipts: if buyer email is set, send a "Your documents have been received" automated email when all required docs hit "received" status
- [ ] Deal health score: simple formula (days in stage + interaction recency + document completeness) shown as a color bar on deal cards — red means at risk, green means on track

---

## How to Use This File
Start every Claude Code session with:
```
Read CLAUDE.md. We are currently on Phase [X]. 
Continue from where we left off. Start with the first unchecked task.
```
Check off tasks as they are completed. Do not skip phases.
