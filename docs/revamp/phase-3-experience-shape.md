APPROVAL STATUS: APPROVED (with unresolved items — see Section 10)

> Phase 3 of the BrokerFlow design workstream. Approved by the product owner. This document is the implementation source of truth for information architecture, shared layout scaffolding, responsive behavior, and shared screen patterns across the authenticated dashboard. It is built directly on top of [`phase-2-visual-system.md`](./phase-2-visual-system.md) (Phase 2, frozen) and must not diverge from those tokens.
>
> **This is a structural and visual redesign brief. No functional behavior, field, permission, or data flow changes are proposed or authorized anywhere in this document** — every decision below is scoped to layout, navigation structure, responsive handling, and component consolidation. Where inventory items below look like behavior (e.g. "consolidate two components into one"), the intent is identical output through less duplicated code, not a product change.

---

## 1. Feature Summary

Redesign the information architecture, shared layout scaffolding, and responsive behavior of the authenticated BrokerFlow dashboard — Pipeline, Deal detail, Contacts, Inventory, Team, Broker views, Settings/Billing, Admin — onto the frozen visual system in `DESIGN.md`. Every field, permission gate, and API call stays exactly as inventoried in Section 11. This is a structural and visual pass, not a functional one.

## 2. Primary User Action

Per screen, unchanged from today:

| Screen | Primary action |
|---|---|
| Pipeline | Move a deal forward, spot what's stale |
| Deal detail | Check document status, see the commission number |
| Inventory | Find an available unit to pitch to a buyer |
| Contacts | Find a client and see their deal history |
| Team | Manage members, see who's active |
| Settings | Manage billing, invite a broker |

The redesign's job is to make these faster to reach and less duplicated in code, not to change what they are.

## 3. Design Direction

- **Color strategy:** Restrained (per `DESIGN.md` §2 and the product register default) — near-white surfaces, single navy accent, gold essentially unused inside the CRM.
- **Theme:** Light only. Scene: an agent glancing at the screen in bright outdoor light between site visits — a dark theme would fight glare, not help it. No dark mode in this pass (see `DESIGN.md` §10.2, still open).
- **Type:** One family (Geist) for the entire dashboard, fixed rem scale (not the clamp/fluid scale reserved for brand moments) — per `DESIGN.md` §1's product-register rule. Newsreader stays fully out of scope for this surface (landing/onboarding only).
- **Anchor references:** Linear (tight hierarchy, no chrome), plus BrokerFlow's own existing patterns where they already work — the ad hoc header/eyebrow pattern found independently in Contacts/Team/Settings/Inventory is worth promoting to a real shared component, not replacing with something new.

## 4. Scope

- **Fidelity:** Design brief / spec, high level of detail, no code.
- **Breadth:** Whole authenticated dashboard surface — Pipeline, Deal detail (4 tabs), Contacts (list + detail), Inventory, Team, Broker dashboard + agent detail, Settings, Billing, Admin GCash queue.
- **Explicitly excluded:** marketing landing (`/`), auth/OTP flow (`/auth/*`), checkout (`/checkout*`), legal pages (`/privacy`, `/terms`), and the public unauthenticated broker share link (`/broker/[token]`). These are a different register (brand, not product) and fall outside the operational-CRM scope of the Phase 2 visual contract.
- **Interactivity:** Static brief — layouts, component inventory, responsive rules. Not an interactive prototype, not code.
- **Time intent:** Present the complete system in this pass; implementation begins only after this document is confirmed approved.

## 5. Layout Strategy

### 5.1 Global shell

Today, navigation is two independently-coded files (`SideNav.tsx`, `BottomNav.tsx`), each recomputing its own active-route logic (`pathname.startsWith(...)`, duplicated in both files) and each independently mounting a `FollowUpDrawer` instance.

**Redesign:** one shared nav shell — a single source of truth for nav items, order, and active-route detection — rendered as a fixed 224px sidebar at ≥1024px and a fixed bottom tab bar below that breakpoint. Same visual pattern as today, now structurally unified instead of duplicated. `FollowUpDrawer` mounts once at the shell level, triggered from whichever nav surface (sidebar button or bottom-tab icon) is currently visible, rather than being instantiated twice.

FAB (mobile-only, routes to Pipeline, hidden on screens that already have their own contextual add button — Pipeline, Settings, Broker, Deal detail) — kept exactly as-is.

### 5.2 Pipeline

Board stays the primary screen and the primary landing destination after `/dashboard`. The toolbar (search, sort dropdown, developer/stage filter pills, summary strip) currently exists as two independently authored JSX blocks — roughly 200 lines of near-duplicate markup for desktop vs. mobile (`hidden lg:flex` / `lg:hidden` pairs).

**Redesign:** one responsive toolbar component that reflows (inline row on desktop → stacked/horizontally-scrollable strip on mobile) instead of two authored versions. Same filters, same summary numbers (Active / Pipeline value / Follow-up / Closed), same drag-and-drop (dnd-kit, mouse/touch/keyboard sensors) and swipe gestures (swipe-right archive, swipe-left mark-contacted) on `DealCard`.

The desktop-hover-reveal vs. always-visible 3-dot card menu (currently `md:opacity-0 md:group-hover:opacity-100` on desktop, always visible on touch) is standardized to one rule: **visible affordance on touch, hover-reveal on pointer-fine devices** — same two behaviors that exist today, applied consistently instead of ad hoc per component.

### 5.3 Deal detail

Keep the 4-tab structure exactly: Overview, Docs, Commission, Activity. Reskin the tab bar onto the shared type/spacing/radius tokens; do not restructure the tab set or reorder tabs. `BlurGate` (Docs tab, free-tier gating) and the stage-picker are restyled, not restructured — same blur-and-veil pattern, same trigger conditions.

Property-type-conditional field groups (Condo / House & Lot / Lot Only / Commercial, per `ContactSection.tsx`) render exactly the same fields per type; only the shared form-row/label styling changes.

### 5.4 Contacts, Team, Settings, Inventory

These four screens each independently hand-roll the same two patterns:

- **Header pattern:** `bg-white border-b border-gray-100 px-5 pt-8 pb-5` + a 10px uppercase tracked eyebrow + a 24px extrabold title — repeated verbatim across all four screens.
- **Card shell:** `bg-white rounded-2xl border border-gray-100/200 p-4/p-5` — the de facto "Card" pattern, repeated ad hoc with no extracted component.

**Redesign:** promote both to real shared components — `PageHeader` and `Card` — used identically everywhere instead of four copy-pasted Tailwind strings. Visual output matches the approved `DESIGN.md` tokens exactly; the only change is that it's one component definition instead of four independent copies that can silently drift.

Inventory's status-cycle tap target, photo lightbox, team-visible toggle (owner-only, shown only when `isInTeam`), and CSV import modal are preserved as-is, restyled onto the shared tokens.

### 5.5 Team / Broker dashboard / Broker agent detail

Owner-only member list (`isOwner` gate) and remove-member action (which also flips the removed member's `inventory.team_visible` to false) stay gated exactly as today — no change to the `broker_agent_links` ownership model. Broker's read-only aggregate view (`total_deals`, `total_value`, `closed_deals`, `stale_deals`, `by_stage`) and per-agent drill-down keep their current data shape; the visual treatment is brought in line with the rest of the dashboard rather than reading as a separate "portal" (today it's visually consistent already — this is a confirmation of intent, not a change).

### 5.6 Settings / Billing / Admin GCash

Settings' conditional rows are preserved exactly:
- "Broker Dashboard" link shown only if `brokerLinkCount > 0`.
- "Team" section (leave-team button) shown only if `teamMembership.isMember`.
- "Invite my broker" gated by plan (`UpgradeGate` when free).

All restyled onto the shared `Card`/row pattern from §5.4, with no change to the conditionals themselves.

Billing (`profiles.{is_unlocked, payment_verified, subscription_status, subscription_id, gcash_reference_number}`, with the migration-009-fallback query preserved) and Admin GCash (env-allowlist gate, `subscription_status = 'gcash_pending'` queue, "Mark Verified" action) get a visual reskin only — no IA change, since Admin GCash is a narrow single-purpose queue that doesn't benefit from restructuring.

### 5.7 Upgrade / gating components

`UpgradeGate` (inline locked row), `BlurGate` (blur + unlock banner over real content), and `SoftUpgradeModal` (modal upsell) are kept as **three distinct patterns**, since they already map to three genuinely different contexts (a locked list row, a blurred tab's content, an interruptive upsell moment). Restyle onto the shared token system; do not consolidate into one component, since consolidating would change where and how upgrade prompts appear — a functional change explicitly out of scope.

## 6. Key States

Every screen already has, and keeps: default, loading (skeleton `animate-pulse` blocks — restyled, not restructured), empty, error (`dashboard/error.tsx` plus per-route `loading.tsx` files), and — for Pipeline specifically — offline (the `localStorage` cache under `brokerflow_pipeline_v1` plus resync-on-`online`-event, preserved exactly). Free-tier variants of gated features (Follow-ups, Broker invite, Docs tab) remain a state of the existing screen, not a separate screen.

## 7. Interaction Model

Unchanged: dnd-kit drag on Pipeline (mouse/touch/keyboard sensors), swipe-right-to-archive / swipe-left-to-log-contact on `DealCard`, tap-to-cycle status on Inventory and Documents, optimistic PATCH-then-reconcile pattern throughout (stage change, document status, inventory status/team-visible toggle). The only interaction-level change proposed anywhere in this document is the 3-dot menu visibility rule in §5.2 — cosmetic consistency, not new behavior.

## 8. Content Requirements

No copy changes. Existing microcopy (empty states, gating banners, error messages, tab labels, nav labels) carries over verbatim; this pass is layout/visual, not a copy pass.

## 9. Recommended References

- `layout.md` — unifying the duplicated responsive JSX (§5.1 nav shell, §5.2 Pipeline toolbar) into single reflowing components.
- `interaction-design.md` — Deal detail's field-heavy forms and property-type-conditional field groups (§5.3).
- `extract.md` — once this document is implemented, formally pull `PageHeader` / `Card` / `FilterPill` into a real shared design-system package rather than leaving them as ad hoc per-screen markup.

## 10. Unresolved — requires explicit confirmation before implementation

These were flagged as open at the time this document was written and have **not yet been resolved by the product owner**. They are asserted defaults, not decisions — implementation should not proceed on them until confirmed or overridden:

1. **Canonical nav order & Follow-ups placement.** Today, desktop (`SideNav.tsx`) orders items Pipeline · Contacts · Inventory · Team · Follow-ups(button) · Settings, while mobile (`BottomNav.tsx`) orders them Pipeline · Contacts · Inventory · Team · Settings · Follow-ups(tab) — Follow-ups is treated as a 6th nav destination on mobile but as a drawer-trigger button on desktop. **Proposed default:** standardize on "Follow-ups is always a drawer trigger, never a nav destination," with canonical order Pipeline · Contacts · Inventory · Team · Settings on both breakpoints. **Needs sign-off** — this changes mobile's current tab count from 6 to 5, which is a visible (if arguably cosmetic) behavior change for an existing user.
2. **Scope of component consolidation.** This document proposes collapsing `SideNav.tsx` + `BottomNav.tsx` into one shared shell, mounting `FollowUpDrawer` once instead of twice, and merging Pipeline's desktop/mobile toolbar JSX into one reflowing component (§5.1, §5.2). These are structural/implementation-architecture changes bundled into a document that was scoped as "layout and visual, not functional" — **needs explicit sign-off that structural consolidation of this kind is in scope for this phase**, versus being deferred to a separate refactor pass.
3. **Admin GCash treatment.** Proposed as visual-reskin-only with no IA change (§5.6). Flagging for confirmation since it's the one screen in this inventory not otherwise touched by the shared `PageHeader`/`Card` promotion in §5.4 — **confirm whether it should also adopt those shared components**, or intentionally remain a one-off admin utility screen.

## 11. Current-state inventory (grounding reference — preserve exactly)

This section is the factual baseline the redesign above is built against. Every field, permission, and data flow listed here must be preserved unchanged through implementation. It is not a design decision; it is the constraint set.

### 11.1 Routes / screens

**Dashboard** (behind `src/app/dashboard/layout.tsx:9-38` auth gate; free tier allowed, no subscription check at layout level)

| Path | File | Type | Purpose |
|---|---|---|---|
| `/dashboard` | `src/app/dashboard/page.tsx` | redirect/entry | Entry redirect |
| `/dashboard/pipeline` | `src/app/dashboard/pipeline/page.tsx` → `PipelineBoard.tsx` | list (Kanban) | 8-stage Kanban board, primary screen |
| `/dashboard/deals/[id]` | `src/app/dashboard/deals/[id]/page.tsx` → `DealDetailView.tsx` | detail (tabbed) | Overview / Docs / Commission / Activity |
| `/dashboard/contacts` | `src/app/dashboard/contacts/page.tsx` | list | Searchable contact list |
| `/dashboard/contacts/[id]` | `src/app/dashboard/contacts/[id]/page.tsx` | detail | Contact profile + linked deals (server component) |
| `/dashboard/inventory` | `src/app/dashboard/inventory/page.tsx` | list | Developer inventory feed, infinite scroll, CSV import |
| `/dashboard/team` | `src/app/dashboard/team/page.tsx` → `TeamDashboard.tsx` | list/settings | Invite members, member list (owner-only), leave-team |
| `/dashboard/broker` | `src/app/dashboard/broker/page.tsx` → `BrokerDashboard.tsx` | list | Broker's read-only aggregate view of linked agents |
| `/dashboard/broker/[agentId]` | `src/app/dashboard/broker/[agentId]/page.tsx` | detail | Broker's view of a single agent's pipeline |
| `/dashboard/settings` | `src/app/dashboard/settings/page.tsx` | settings | Account, Billing link, Broker Dashboard link, Team membership, Invite-my-broker, Sign out |
| `/dashboard/settings/billing` | `src/app/dashboard/settings/billing/page.tsx` → `BillingView.tsx` | settings | Plan, pause/cancel/resume, GCash |
| `/dashboard/admin/gcash` | `src/app/dashboard/admin/gcash/page.tsx` → `GCashAdminTable.tsx` | admin list | GCash pending-verification queue, admin-only |
| `/dashboard/error.tsx`, `inventory/loading.tsx`, `deals/[id]/loading.tsx`, `pipeline/loading.tsx`, `settings/loading.tsx` | — | error/loading | Route-level error & skeleton states |

**Non-dashboard (out of scope for this phase, listed for completeness):** `/` (landing), `/auth/otp`, `/auth/verify`, `/auth/callback`, `/auth/welcome`, `/checkout`, `/checkout/success`, `/checkout/cancelled`, `/broker/[token]` (public share link), `/team/join/[token]`, `/privacy`, `/terms`.

### 11.2 Navigation structure (current implementation)

- **Desktop sidebar** — `src/components/layout/SideNav.tsx`, fixed `w-56`, `hidden lg:flex` (lines 144–151). Items as coded: Pipeline (line 179), Contacts (183), Inventory (187), Team (191), Follow-ups (button opening `FollowUpDrawer`, 195), Settings (235). Free-plan users see an "Upgrade" card at the bottom (243–270) linking to `/dashboard/settings/billing`.
- **Mobile bottom tab bar** — `src/components/layout/BottomNav.tsx`, `fixed bottom-0 ... lg:hidden` (line 33). Six items, in order: Pipeline, Contacts, Inventory, Team, Settings, Follow-ups (lines 43–164).
- **FAB** — `src/components/layout/FAB.tsx`, mobile-only, routes to `/dashboard/pipeline`, hidden on pipeline/settings/broker/deal-detail routes (lines 12–17).
- **FollowUpDrawer** — `src/components/layout/FollowUpDrawer.tsx`, bottom-sheet, triggered from both nav bars; shows next-action/stale deals; "Log" (opens `QuickLogSheet`) and "Snooze 2d" per row (189–203). Free users see `UpgradeGate` instead of the list (124–128).
- **Nested tabs within a screen** — `DealDetailView.tsx`, `TABS` const (lines 16–21): Overview / Docs / Commission / Activity.
- **Active-route detection** — both nav components independently recompute `onPipeline/onContacts/onInventory/onTeam/onSettings` via `pathname.startsWith(...)` (`SideNav.tsx:91-95`, `BottomNav.tsx:15-19`) — the duplication this redesign consolidates (§5.1).
- **Pipeline's own sub-toolbar** — search, sort dropdown, developer filter pills, stage filter pills, Archived/Board toggle (`PipelineBoard.tsx:377-658`); desktop and mobile have fully separate JSX blocks (the duplication §5.2 consolidates).

### 11.3 Permissions / roles

No formal RBAC table; roles are inferred from relationship rows:

- **Admin** — env-var allowlist (`ADMIN_EMAILS`), not a DB role. `src/app/dashboard/admin/gcash/page.tsx:5,11` redirects non-listed emails; `src/app/api/admin/gcash-verify/route.ts:5,8,18` gates the POST that sets `payment_verified=true` / `subscription_status=gcash_verified`.
- **Team owner vs. member** (`broker_agent_links` row, owned as `broker_user_id` = owner, as `agent_user_id` = member). `src/app/api/team/members/route.ts:18` (`isOwner`), `:69` (`isMember`). Owner-only: viewing member list + active-deal counts (37–64), removing a member (`DELETE`, 76–98, which also flips that member's `inventory.team_visible` to false). `TeamDashboard.tsx:89,118` gates the member-list section on `isOwner`. `settings/page.tsx:140` gates the "Broker Dashboard" nav row on `brokerLinkCount > 0`; `:166-180` gates the "Team"/leave-team section on `teamMembership.isMember`.
- **Deal/contact/inventory ownership** — no roles; row-level `user_id` scoping enforced per API route via `resolveUserId()` + `.eq("user_id", userId)` (e.g. `src/app/api/deals/[id]/route.ts:19,58,83`). API routes use the service-role Supabase client (`src/lib/supabase/server.ts:31`, bypasses RLS) and manually filter by `user_id` — ownership is enforced in application code for these routes.
- **Inventory team-visibility** — boolean flag, not a role. Toggle shown only to the owning user when `isInTeam` (`inventory/page.tsx:828`); other team members see `team_visible` items read-only.
- **Free vs. paid ("Solo") gating** — not a role, affects visibility/editability. `src/lib/subscription.ts`: `getUserPlanId()` returns `"pro"` or `null`; `isFree()` = `planId === null`. `FREE_DEAL_LIMIT = 5` constant still defined but per `CLAUDE.md` this cap was removed from the API — verify current enforcement before assuming either way. Gated features: Follow-up reminders (`SideNav`/`BottomNav`/`FollowUpDrawer` via `isFree`), Broker Invite (`UpgradeGate` in `settings/page.tsx:193-200`), Document tracker tab (`BlurGate` in `DealDetailView.tsx:260-266`) — interaction-log gating status was noted as "decision deferred" in `CLAUDE.md` Phase 9F; check current state before assuming it's locked.
- **Dev bypass** — `src/lib/auth.ts:8-11`, repeated inline in `dashboard/layout.tsx:10`, `settings/page.tsx:69`, `billing/page.tsx:7`, `broker/page.tsx:6`: `NODE_ENV === "development" && DEV_USER_ID` short-circuits real auth, hard-gated to non-production (`auth.ts:12-14`).

### 11.4 Data flows per screen

- **Pipeline** — `GET /api/deals` (+`?archived=1`), rows mapped via `mapRow()`. Drag-end → `PATCH /api/deals/[id]` `{stage}` (persists `last_stage_change`; may return `perDealCheckoutUrl` → `PerDealPrompt`, or trigger `TurnedOverCelebration` on `turned_over`) + fire-and-forget `POST /api/deals/[id]/activity`. Swipe-right → `POST /api/deals/[id]/archive`. Swipe-left → `POST .../activity`. Delete → `DELETE /api/deals/[id]`. Restore → `POST /api/deals/[id]/archive?restore=1`. Full deal list cached to `localStorage` (`brokerflow_pipeline_v1`), resynced on `online` event.
- **Deal detail** — stage picker → `PATCH /api/deals/[id]` `{stage}` + `POST .../activity`. Inline field edits (`ContactSection`) → `PATCH /api/deals/[id]` with whitelisted fields (`pickDealFields`, `src/lib/validate.ts:62-165`). Duplicate → `POST /api/deals/[id]/duplicate`. Docs tab (`DocumentTracker`) → `GET/PATCH /api/deals/[id]/documents`. Activity tab (`InteractionLog`) → `GET/POST/DELETE /api/deals/[id]/interactions`. Commission tab is fully client-side/localStorage (`bf_dev_presets`), no network calls except PDF export (blob URL).
- **Contacts list** — `GET /api/contacts?q=`, debounced 250ms.
- **Contact detail** — server component, single Supabase query joining `contacts` + `deals(...)`, computed client-side aggregates (active/closed/unit-value totals).
- **Inventory** — `GET /api/inventory?page&q&unit_type&status` (paginated/infinite-scroll). Status-badge tap → optimistic `PATCH /api/inventory/[id]` `{status}`. Team-visible toggle → `PATCH .../{team_visible}`. "Verify All" → `PATCH /api/inventory` (bulk). Add/Edit → `AddInventoryModal` → `POST/PATCH /api/inventory[/id]`. Delete → `DELETE /api/inventory/[id]`. CSV import → `CSVImportModal` → `POST /api/inventory/import`. Team membership check → `GET /api/team/members`.
- **Team** — `GET /api/team/members` → `{isOwner, isMember, ownerName, members[], currentUserId}`. Remove member → `DELETE /api/team/members?memberId=`. Invite generation → `TeamInviteSection` (presumably `POST /api/team/invite`).
- **Broker dashboard** — `GET /api/broker/agents` → per-agent summaries (`total_deals, total_value, closed_deals, stale_deals, by_stage`).
- **Broker share view** (out of scope, listed for completeness) — server-fetched `BrokerPayload`; client-side "claim dashboard" flow auto-triggers on `?claim=1`.
- **Settings** — server component reads `profiles` (upsert-if-missing), `broker_agent_links` count (owner) and membership (member), plan via `getUserPlanId()`. Renders `ProfileForm` (mutates via `/api/profile`), `BrokerInviteSection`/`UpgradeGate`, `LeaveTeamButton` (→ `/api/team/leave`), `SignOutButton`.
- **Billing** — reads `profiles.{is_unlocked, payment_verified, subscription_status, subscription_id, gcash_reference_number}`, with a fallback query if migration-009 columns are absent. Actions in `BillingView` call `/api/billing/{cancel,pause,resume}` and `/api/gcash-unlock`.
- **Admin GCash** — reads `profiles` filtered `subscription_status = 'gcash_pending'`. "Mark Verified" → `POST /api/admin/gcash-verify`.
- **Follow-ups (global)** — `DashboardDataProvider.tsx` polls `GET /api/user/plan` then `GET /api/followups` every 5 min (skipped entirely if free); feeds both nav bars' badge counts and Pipeline's overdue-dot logic.

### 11.5 Shared components already in use

- `src/components/ui/{Badge,Pill,ProgressBar,Switch,Button,Icon,Icons}.tsx` — base primitives, currently under-used (e.g. `FilterPill` is redefined locally in `PipelineBoard.tsx:35-47` rather than reusing `ui/Pill.tsx` — a consolidation candidate).
- `src/components/ui/UpgradeGate.tsx` — inline locked-feature row (Settings, `FollowUpDrawer`).
- `src/components/ui/BlurGate.tsx` — blur-content-with-unlock-banner wrapper (Deal detail Docs tab).
- `src/components/ui/SoftUpgradeModal.tsx` — modal upsell (Pipeline, Deal detail, `FollowUpDrawer`).
- `src/components/pipeline/TurnedOverCelebration.tsx` — shared between `PipelineBoard.tsx` and `DealDetailView.tsx`, both fire it on `stage === "turned_over"`.
- `src/components/pipeline/DealCard.tsx` — used in both `Column.tsx` (board) and as the `DragOverlay` ghost (`PipelineBoard.tsx:749`).
- `src/components/deals/{ContactSection,DocumentTracker,CommissionCalc,InteractionLog}.tsx` — one component per deal-detail tab, each self-contained with its own fetch/loading/error state.
- `FollowUpDrawer.tsx` — currently mounted independently inside both `SideNav.tsx` and `BottomNav.tsx` (the duplication §5.1 consolidates).
- Card-style containers and the header pattern (§5.4) — repeated ad hoc across Contacts, Team, Settings, Inventory, Broker with no extracted component.
- Modals follow a `modal-backdrop` + `modal-dialog`/`modal-sheet` CSS-class convention (e.g. `inventory/page.tsx`'s `DeleteModal`, `CreateDealSheet`, `FollowUpDrawer.tsx`).

### 11.6 Responsive handling today

- Layout-level split: `src/app/dashboard/layout.tsx:24-34` — `lg:flex` with `SideNav` (`hidden lg:flex`) + content `pb-16 lg:pb-0 lg:pl-56`.
- Nav components are two entirely separate files rather than one component with breakpoint variants (§5.1).
- `PipelineBoard` duplicates entire UI blocks per breakpoint instead of reflowing one: desktop toolbar `hidden lg:flex` (line 439), mobile summary strip `lg:hidden` (553), mobile search+sort bar `lg:hidden` (582), mobile filter pills `lg:hidden` (638) (§5.2).
- Desktop-only inline metrics in the Pipeline header (`hidden lg:flex`, 353) vs. mobile-only horizontal summary strip (`lg:hidden`, 552) show the same 3 numbers in different visual forms.
- `DealCard` layers touch-only swipe gestures (lines 59–86) on top of dnd-kit drag-and-drop (mouse/touch/keyboard sensors, `PipelineBoard.tsx:130-134`); 3-dot menu is `md:opacity-0 md:group-hover:opacity-100` on desktop, always visible on touch (`DealCard.tsx:171`) — the rule §5.2 standardizes.
- `FAB.tsx` is `md:hidden`; desktop relies on inline header buttons instead (e.g. Pipeline's "+ Add Deal" pill, `PipelineBoard.tsx:430-434`, always visible, separate from the mobile FAB at 756–764).
- Touch target sizing (`min-w-[44px] min-h-[44px]`) is applied per PRODUCT.md's rule in several places (`inventory/page.tsx` lines 202, 667, 852; `FollowUpDrawer.tsx` lines 111, 191, 199) but inconsistently elsewhere — a cleanup candidate under this redesign, not a scope change.
- Heavier modals (`AddInventoryModal`, `CSVImportModal`, `QuickLogSheet`) are `dynamic(..., {ssr:false})` for load performance, unrelated to device targeting.

### 11.7 Fields per major entity (user-facing — must not be dropped or renamed)

**Deal / Lead** (`types/deals.ts`, `types/deal-detail.ts`; editable subset via `pickDealFields`, `src/lib/validate.ts:72-157`):
- Core: `stage`, `buyer_name`, `buyer_phone`, `buyer_alt_phone`, `buyer_email`, `buyer_address`, `buyer_occupation`, `developer`, `project`, `unit_type`, `unit_no`, `floor_level`, `unit_price` (PHP↔centavos), `notes`, `financing_type` (`bank_loan`/`in_house`/`pagibig`), `reservation_fee`, `contact_id`, `checked_docs[]` (legacy), `property_type` (`condo`/`house_lot`/`lot_only`/`commercial`), `last_stage_change`/`updated_at` (system-managed).
- Property-type-conditional fields (`ContactSection.tsx:252-303`): **Condo** → tower_name, floor_level, unit_no, unit_type, lot_area_sqm ("Area"), parking_included. **House & Lot** → lot_area_sqm, floor_area_sqm, bedrooms, bathrooms, storeys. **Lot Only** → block_no, lot_area_sqm, price_per_sqm, lot_classification, corner_lot, tct_cct. **Commercial** → unit_no, floor_level, lot_area_sqm.
- Pipeline card display fields (`DealCard.tsx`): clientName, property (unit_no · project), developer, days-in-stage pill, overdue-action dot, 3-dot menu (Archive/Delete).

**Contact** (`types/crm.ts:1-13`, `contacts/[id]/page.tsx:68-74`): full_name, phone, alt_phone, email, occupation, address, notes; computed: active-deal count, closed-deal count, total unit value. List screen shows only full_name + phone/email/occupation fallback + latest-deal stage badge + deal count.

**Interaction** (`types/crm.ts:17-26`, `InteractionLog.tsx`): type (call/message/site_visit/email/meeting/note), summary, next_action, next_action_date, created_at, relative-time display, deletable.

**Deal Document** (`types/crm.ts:30-41`, `DocumentTracker.tsx`): doc_key, label, status (not_requested/requested/received/rejected/expired — tap-to-cycle), requested_at, received_at, expires_at (< 30-day "expiring soon" flag), progress % header, "show missing only" filter.

**Inventory Unit** (`types/inventory.ts`, `inventory/page.tsx`): developer, project_name, unit_type, floor_level, unit_no, price, status (available/reserved/sold/for_lease, tap-to-cycle for owner), notes, photo_urls[] (lightbox), source (manual/imported), last_updated (7-day "outdated" badge), team_visible (owner-only toggle when in a team), property_type, tower, unit_area_sqm, price_per_sqm, turnover_quarter/year, parking_slots, view, balcony, lot_area_sqm, floor_area_sqm, bedrooms, bathrooms, storeys, road_frontage, corner_lot, total_floor_area, num_floors, usage. **Note:** only developer/project_name/unit_type/floor_level/price/notes/photos are rendered per-card today; the extended fields may only appear in the Add/Edit modal — verify `AddInventoryModal.tsx` field parity before assuming any field is unused.

**Commission** (`CommissionCalc.tsx`, entirely client-side, never persisted to DB): unitPrice, devRate (%), coBrokerSplit (%), cwtEnabled + cwtRate (%), vatLiable (bool) → computed grossCommission, coBrokerShare, cwtDeduction, vatDeduction, agentNet, totalDeductions, effRate; developer-rate presets stored in `localStorage["bf_dev_presets"]`.

**Team / User** (`profiles` table): full_name, phone, email (from auth), plus billing fields (is_unlocked, payment_verified, subscription_status, subscription_id, gcash_reference_number — settings/billing/admin screens only). Team member row (`TeamDashboard.tsx:6-11`): id, full_name, joined_at, active_deals count. Broker agent summary (`BrokerDashboard.tsx:11-22`): agent_user_id, full_name, linked_at, summary{total_deals,total_value,closed_deals,stale_deals}, by_stage map.
