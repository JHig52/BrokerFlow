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

## How to Use This File
Start every Claude Code session with:
```
Read CLAUDE.md. We are currently on Phase [X]. 
Continue from where we left off. Start with the first unchecked task.
```
Check off tasks as they are completed. Do not skip phases.
