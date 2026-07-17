# BrokerFlow PH — Build Guide for Claude Code

## What We're Building
A mobile-first pipeline and operations tool for independent Philippine real estate agents. 
Agents manage leads across multiple developers, track buyer documents, calculate commissions, 
and get follow-up reminders — all in one place.

## Tech Stack
- **Framework:** Next.js 16 (App Router) + TypeScript
- **Mobile:** Expo (React Native) — build after web is stable
- **Database + Auth:** Supabase (phone OTP, RLS, real-time)
- **Payments:** LemonSqueezy (cards/subscriptions) + GCash manual unlock flow — **dormant during beta, see Monetization status below**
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
**Phases 1–9D fully built.** Migrations 001–016 applied to remote Supabase.
Recent additions: security hardening (rate limiting on all API routes, CSP, audit log),
CRM layer (contacts, interactions, deal_documents), inventory CSV import, beta codes system.

**Payment pivot (Phase 1):** PayMongo replaced by LemonSqueezy (cards) + GCash manual unlock.
`/api/webhooks/lemonsqueezy` handles subscription events. GCash uses honor-system unlock
with manual admin verification via `profiles.gcash_reference_number`.

**Monetization status: the product is 100% free during beta — no paywall.** `NEXT_PUBLIC_FREE_BETA_MODE=true`
in `.env.local` makes `getUserPlanId()` (`src/lib/subscription.ts`) return `"pro"` for every authenticated
user, computed fresh on every call and never written to `profiles.is_unlocked` — unsetting the flag instantly
restores real per-user gating with no data to revert. All paywall UI (`UpgradeGate`, `BlurGate`,
`SoftUpgradeModal`, `FreeLimitModal`, `PerDealPrompt`, the Settings "Billing" nav row, the "Free plan" sidebar
card, the per-deal ₱199 checkout prompt) has been **deleted**, since it was permanently unreachable dead code
under this flag. The billing/payment backend (checkout page, LemonSqueezy webhook, GCash unlock + admin-verify
routes, `/dashboard/settings/billing`) is left in place but unlinked from the main app — orphaned, not deleted,
so gating can be reintroduced post-beta by flipping the flag back and rebuilding the removed UI with current
pricing. Do not re-add `isFree`/`isUnlocked`/`UpgradeGate`-style gating to any screen while this flag is true.

**Phases 9E and Phase 8 (launch prep) still have open items — see below.**

---

## Phase 1 — Foundation ✅
**Goal:** Real auth and payments working end to end.

### Tasks
- [x] Wire Supabase phone OTP to `/auth/otp` and `/auth/verify`
- [x] Create Supabase tables: `users`, `subscriptions`, `deals`, `documents`, `activities`
- [x] Add RLS policies: users can only read/write their own data
- [x] Wire LemonSqueezy checkout to plan selection page (pivoted from PayMongo)
- [x] Create `/api/webhooks/lemonsqueezy` to receive subscription events
- [x] GCash manual unlock via `/api/gcash-unlock` (honor-system, admin verifies `gcash_reference_number`)
- [x] On successful payment: update `profiles.is_unlocked` in Supabase
- [x] Gate `/dashboard` behind active subscription check — **currently bypassed app-wide by `NEXT_PUBLIC_FREE_BETA_MODE`, see Monetization status above**
- [ ] **Test full loop: login → pay via LemonSqueezy → dashboard unlocks** (deferred — not applicable while in free beta)

### Supabase Schema
**Source of truth: `supabase/migrations/*.sql`** — do not trust prose schemas; they drift.
Key facts as implemented:

- `deals` uses `buyer_name` / `buyer_phone` (NOT `client_name`), `project` + `unit_no`, and `unit_price` **bigint in centavos**.
- The reservation stage id is `reservation_fee_paid`.
- Plan ids: `solo_monthly`, `solo_yearly`, `per_deal`, `team`, `brokerage` (see `src/types/plans.ts`).
- Access is controlled by `profiles.is_unlocked` (boolean) — not subscription rows.
- Money is always integer centavos end to end.
- Other tables: `profiles`, `inventory`, `broker_invites`, `broker_agent_links`, `webhook_events`, `deal_charges`, `beta_codes`, `beta_redemptions`, `audit_events`.

---

## Phase 2 — Pipeline Board ✅
- [x] Build `/dashboard/pipeline` — Kanban with 8 columns
- [x] Drag cards between columns → updates `stage` and `last_stage_change`
- [x] "Add Deal" button → modal with contact typeahead + duplicate detection
- [x] Filter bar: by developer, by stage
- [x] Empty state with clear CTA
- [x] Offline: cache pipeline in localStorage, sync on reconnect

---

## Phase 3 — Deal Detail ✅
- [x] Build `/dashboard/deals/[id]`
- [x] Client info, property info, current stage, activity log
- [x] Document checklist per financing type (bank loan / in-house / Pag-IBIG)
- [x] Commission calculator (private, localStorage only) with PDF export
- [x] Activity log → `deal_activity` table

---

## Phase 4 — Follow-Up Reminders ✅
- [x] Supabase Edge Function `check-followups` — daily at 8am PH time
- [x] Queries stale deals (not updated in 3+ days, not turned_over)
- [x] Push notifications via Expo Push API
- [x] In-app follow-up bell/drawer with `next_action_date` support
- [x] Agent can snooze a reminder per deal

---

## Phase 5 — Developer Inventory Feed ✅
- [x] `inventory` table with privacy + team_visible columns (migration 015)
- [x] `/dashboard/inventory` — searchable, filterable by developer / unit type / price
- [x] Items older than 7 days show ⚠ badge
- [x] Manual entry form
- [x] Photo upload to Supabase Storage (`inventory-photos` bucket)
- [ ] External: configure Make.com → Google Document AI → POST `/api/inventory/import`

---

## Phase 6 — Billing Management ✅ (dormant — see Monetization status)
- [x] `/dashboard/settings/billing` — current plan, next billing date — page still exists, unlinked from Settings nav
- [x] Pause / cancel / resume subscription
- [x] Per-deal ₱199 charge at `turned_over` — prompt UI removed, was already unreachable (no route ever set `perDealCheckoutUrl`)
- [x] Annual plan option (`solo_yearly`) — 2 months free

---

## Phase 7 — Team Features ✅
- [x] Agent generates broker invite link (30-day expiry)
- [x] Broker read-only view: pipeline summary, deal counts, commission totals
- [x] Team join via invite token with leave/rejoin support
- [x] Inventory items can be marked `team_visible`

---

## Phase 8 — Launch Prep 🚧
- [ ] **Test on real Android device via Expo Go**
- [ ] **Fix mobile layout issues (buttons too small, text overflow)**
- [x] Loading states and error messages everywhere
- [x] Privacy Policy and Terms of Service pages
- [ ] **Connect custom domain**
- [ ] **Set up error monitoring (Sentry free tier)**
- [x] **Deploy to Vercel** ✅
- [x] **GCash admin tooling** — `/dashboard/admin/gcash` lists `gcash_pending` accounts; "Mark Verified" button calls `/api/admin/gcash-verify` (sets `payment_verified=true`, `subscription_status=gcash_verified`). Gate: `ADMIN_EMAILS` env var.

---

## Phase 9 — CRM Layer 🚧

### 9A — Contact Layer ✅
- [x] `contacts` table + `contact_id` FK on `deals` (migration 013)
- [x] `/dashboard/contacts` — searchable list sorted by `updated_at`
- [x] `/dashboard/contacts/[id]` — all linked deals, timeline of interactions
- [x] Add Deal modal: typeahead search by name/phone, auto-links `contact_id`
- [x] Duplicate detection: warns "Possible duplicate — [name] has this number"
- [x] Lazy migration: seeds contacts from existing `buyer_name/phone` on first open
- [x] RLS: contacts are private per `user_id`

### 9B — Communication Log & Next Action 🚧
- [x] `interactions` table (migration 013)
- [x] Structured interaction log in Activity tab (type selector: Call/Message/Visit/Email/Meeting/Note)
- [x] Next action text + date picker per log entry
- [x] Timeline rendering with type icons
- [x] Follow-up drawer shows `next_action_date` alongside stale deals
- [x] **Deal card pipeline badge: orange dot when next action is due today or overdue**
- [ ] **"Quick log" from follow-ups drawer: tap deal → bottom sheet with log form, no navigation**

### 9C — Document Tracker ✅
- [x] `deal_documents` table with `doc_status` enum (migration 013)
- [x] Docs tab seeds rows from `DOC_ITEMS` on first open (migrating `checked_docs`)
- [x] Status chips: Not Requested / Requested / Received / Rejected / Expired — tap to cycle
- [x] Requested date shown; Expired date with expiry indicator
- [x] Progress header: "X of Y received"
- [x] "Show missing only" filter toggle
- [x] Backward compat: `checked_docs` stays on `deals`, no longer source of truth

### 9D — Commission Calculator ✅
- [x] CWT toggle + rate input (default 10%, devs may use 5%)
- [x] Correct calculation order: gross → co-broker → CWT → VAT = net
- [x] CWT line shown separately in PDF export for tax filing
- [x] Developer preset system (localStorage: `bf_dev_presets`) — saves name + rate + CWT rate
- [x] Effective tax rate summary line: "₱X total deductions (Y%)"

### 9E — Inventory Import 🚧
- [x] `/api/inventory/import` endpoint — accepts JSON array, upserts on `developer+project_name+unit_type+floor_level`
- [ ] **CSV import UI: file picker → parse → preview table → confirm import**
- [ ] **Tag each batch with `import_source` and `imported_at` (DB columns not yet in migrations)**
- [ ] **"Mark all as verified today" button — updates `last_updated` without re-importing**
- [ ] **Share inventory item — pre-filled share sheet for Viber/Messenger**

### 9F — Monetization Fix ✅ (superseded — product went 100% free during beta)
- [x] Annual plan option exists (`solo_yearly`)
- [x] Commission calculator ungated (no BlurGate on Commission tab)
- [x] **Free tier cap removed** — `FREE_DEAL_LIMIT` check deleted from both POST `/api/deals` and POST `/api/deals/[id]/duplicate`
- [x] **Interaction log gating decision resolved: not gated.** Nothing is gated — see Monetization status above.
- [x] **"You've earned ~₱X on this deal"** — `TurnedOverCelebration` modal fires on `turned_over` in both `DealDetailView` and `PipelineBoard`; estimates gross + after-CWT using localStorage preset or 5% default
- [x] **Audited which features are gated vs. free — answer: none are gated.** All `UpgradeGate`/`BlurGate`/`SoftUpgradeModal`/`FreeLimitModal`/`PerDealPrompt` call sites and the components themselves were removed as permanently-dead code under `NEXT_PUBLIC_FREE_BETA_MODE`.

---

## Phase 10 — Owned Communication (Stretch, post-beta)
- [ ] In-app Viber/SMS via Semaphore API
- [ ] Message templates per stage
- [ ] Email delivery receipts when all docs hit "received"
- [ ] Deal health score (days in stage + interaction recency + doc completeness)

---

## How to Use This File
Start every Claude Code session with:
```
Read CLAUDE.md. Continue from where we left off. Start with the first unchecked task.
```
Check off tasks as they are completed.
