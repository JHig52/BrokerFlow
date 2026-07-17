# Phase 9C — Corrections Handoff

**Branch:** `revamp/phase-6a`  
**Date:** 2026-07-17  
**Author:** Claude Code (Phase 9C triage & corrections)  
**Based on:** Phase 9B Opus review (`docs/revamp/phase-9b-opus-review.md`)

---

## Findings Disposition

### P1 — All accepted and fixed

| ID | Summary | Status | Commit |
|----|---------|--------|--------|
| 9B-01 | `/auth/welcome` unreachable in production — proxy redirect bounced authenticated users | **FIXED** | `572ff17` |
| 9B-02 | Deep-link `next` param silently dropped through welcome screen | **FIXED** | `572ff17` |
| 9B-03 | Migrations 017–020 not applied to remote Supabase; welcome-check masked errors | **FIXED (code)** | `572ff17` |
| 9B-04 | Retry after stage-move failure left card in wrong column (UI/DB desync) | **FIXED** | `790cbc0` |
| 9B-05 | Today's PH deals never got orange dot — UTC midnight vs. local midnight | **FIXED** | `2a437bf` |

### P2 — Accepted and fixed

| ID | Summary | Status | Commit |
|----|---------|--------|--------|
| 9B-08 | Back button on deal detail could navigate out of app (Viber/email deep links) | **FIXED** | `c76d851` |
| 9B-09 | Focus trap in Sheet.tsx stole focus from textarea on background refetch | **FIXED** | `c76d851` |
| 9B-10 | FollowUpDrawer dismiss timeout not cleared on unmount — stale setState + double snooze | **FIXED** | `c76d851` |
| 9B-11 | Landing page claimed unshipped push notification | **FIXED** | `adec549` |
| 9B-12 | QA report and CLAUDE.md incorrectly said proxy.ts/middleware not running | **FIXED (docs)** | `a6a1193` + parent repo |

### P2 — Deferred

| ID | Summary | Rationale |
|----|---------|-----------|
| 9B-06 | Google OAuth new users skip welcome screen | Needs design decision (move gate server-side vs. callback check); not blocking beta where OTP is primary |
| 9B-07 | `FREE_DEAL_LIMIT` dead but CLAUDE.md claims it still gates | No impact during beta; requires post-beta design work to re-implement |
| 9B-13 | No `metadataBase` / OG image | Blocked on custom domain (Phase 8 open item) |
| 9B-14 | Five divergent ₱ formatters | Tech debt refactor; no user-visible breakage now |
| 9B-15 | Helper duplication (daysAgo ×4, initials ×4, interaction-type union) | Refactor out of scope |
| 9B-16 | Dead billing surfaces, pipeline/loading.tsx not on Skeleton, everFiltered useEffect | Policy decision on orphaned surfaces; not blocking |
| 9B-17 | Landing page `"use client"` for entire 738-line file | Performance optimization; not blocking |
| 9B-18 | Client-side re-fetch on contact detail, un-memoized DealCard | Performance; not blocking for beta |
| 9B-19 | No `requireUser()` helper — IDOR risk if ownership filter ever omitted | RLS provides second layer post-9B-03; systematic refactor deferred |

---

## Corrections Implemented

### 9B-05 — Overdue dot date math (commit `2a437bf`)

**Root cause:** `new Date("YYYY-MM-DD")` parses as UTC midnight = 08:00 in Philippines (UTC+8). Comparing against `today.setHours(0,0,0,0)` (local midnight) made all "due today" deals test false until 08:00 PH time.

**Fix:** Extracted `isLocalDateDueOrPast(dateStr, localToday)` in `src/lib/date.ts` that parses with `new Date(y, m-1, d)` (local time). Used in the `overdueDealIds` memo in `PipelineBoard.tsx`.

**Test coverage added:** `src/lib/__tests__/date.test.ts` — 5 tests covering today/past/future and timezone invariance. Total tests: 49/49.

### 9B-01 / 9B-02 / 9B-03 — Auth/welcome flow (commit `572ff17` + `695f6a6`)

**9B-01:** `src/proxy.ts` now exempts `/auth/welcome` (and `/auth/callback`) from the authed-user redirect. The exemption list is `AUTH_EXEMPT = ["/auth/welcome", "/auth/callback"]`.

**9B-02:** `VerifyForm.tsx` forwards `?next=…` to `/auth/welcome` when a non-default destination exists. `WelcomePage` reads it through `safeNext()` and uses it as the continue destination.

**9B-03 (code side):** `welcome-check` now fails closed (`showWelcome: false`) when the DB query returns an error, preventing an infinite welcome loop if migrations 017–020 haven't been applied yet.

**Build fix:** `useSearchParams()` in `WelcomePage` required a `<Suspense>` wrapper for static generation (commit `695f6a6`).

> **⚠️ Release-process requirement (9B-03):** Migrations 017–020 (`supabase/migrations/017_*.sql` through `020_beta_welcome.sql`) must be applied to the remote Supabase project **before** the production deploy is promoted. CLAUDE.md states only migrations 001–016 are applied. Run `supabase db push` or apply them via the Supabase dashboard before deploy.

### 9B-04 — persistStage retry (commit `790cbc0`)

**Root cause:** The success path of `persistStage` only called `savedStages.current.set(id, stage)` — the optimistic `setDeals` lived only in `handleDragEnd`. After a PATCH failure + rollback, the Retry toast called `persistStage` directly; on success, no UI update ran.

**Fix:** Added `setDeals((prev) => prev.map((d) => (d.id === id ? { ...d, stage } : d)))` in the success path. No-op on initial drag success (card already in correct column).

### 9B-08 / 9B-09 / 9B-10 — UI interaction (commit `c76d851`)

**9B-08:** DealDetailView back button now checks `document.referrer` origin instead of `window.history.length`. Falls through to `/dashboard/pipeline` when the previous page was external (Viber, email).

**9B-09:** `Sheet.tsx` moved `onClose` to a ref (`onCloseRef`) so the Esc handler always reads the latest callback without including it in the focus-trap effect's deps. Removes focus theft on background refetches.

**9B-10:** `FollowUpDrawer.tsx` tracks `setTimeout` return values in a `useRef<Set<number>>` and clears all timers on unmount via a `useEffect` cleanup.

### 9B-11 — Landing copy (commit `adec549`)

Replaced "Push notification daily at 8 AM" with "Stale deals resurface every morning" — the former described an unshipped Expo mobile capability; the latter describes the shipped follow-ups drawer.

### 9B-12 — Docs (commits `a6a1193` + parent repo `e14026d`)

- `docs/revamp/phase-9a-qa-report.md` §11: retracted the phantom "middleware.ts missing" known issue with an explanation.
- `/Users/jameshiguit/BrokerFlow/CLAUDE.md` self-review rule: corrected to document that Next.js 16 in this project uses `src/proxy.ts` with `export async function proxy`. Includes explicit warning: do **not** rename it to `middleware.ts`.

---

## Changed Files

| File | Finding(s) |
|------|-----------|
| `src/lib/date.ts` *(new)* | 9B-05 |
| `src/lib/__tests__/date.test.ts` *(new)* | 9B-05 |
| `src/components/pipeline/PipelineBoard.tsx` | 9B-05, 9B-04 |
| `src/proxy.ts` | 9B-01 |
| `src/app/auth/verify/VerifyForm.tsx` | 9B-02 |
| `src/app/auth/welcome/page.tsx` | 9B-02 (+ Suspense fix) |
| `src/app/api/auth/welcome-check/route.ts` | 9B-03 |
| `src/app/dashboard/deals/[id]/DealDetailView.tsx` | 9B-08 |
| `src/components/ui/Sheet.tsx` | 9B-09 |
| `src/components/layout/FollowUpDrawer.tsx` | 9B-10 |
| `src/app/_landing-page.tsx` | 9B-11 |
| `docs/revamp/phase-9a-qa-report.md` | 9B-12 |
| `/Users/jameshiguit/BrokerFlow/CLAUDE.md` | 9B-12 |

---

## Commits (brokerflow repo, revamp/phase-6a)

| SHA | Description |
|-----|-------------|
| `2a437bf` | fix(pipeline): parse next_action_date as local date so today's PH deals show orange dot |
| `572ff17` | fix(auth): exempt /auth/welcome from proxy redirect; forward next param; fail-close welcome-check |
| `790cbc0` | fix(pipeline): re-apply optimistic stage move on persistStage retry success |
| `c76d851` | fix(ui): back button stays in-app; focus trap; timeout cleanup |
| `adec549` | fix(landing): replace unshipped push notification claim with accurate copy |
| `a6a1193` | docs: retract phantom middleware known-issue from 9A QA report |
| `695f6a6` | fix(auth): wrap WelcomePage useSearchParams in Suspense boundary |

---

## Tests & Build Checks

| Check | Result |
|-------|--------|
| `tsc --noEmit` | ✅ Exit 0 |
| `vitest run` | ✅ 49/49 (6 files — 5 new date tests added) |
| `next build` | ✅ Exit 0, 46 routes, `ƒ Proxy (Middleware)` |

---

## Browser Checks

All authenticated workflows tested in Phase 9A under DEV bypass. The Phase 9C corrections focused on:

- **Auth/welcome flow (9B-01/02):** Cannot be verified without a real Supabase session (the dev bypass leaves `user` null in the proxy, masking 9B-01). Verification required before release: complete OTP login with real Supabase credentials, confirm welcome renders once, `beta_welcome_seen` flips true, second login skips welcome and respects `next`.
- **Stage retry (9B-04):** Requires simulating a PATCH failure (browser DevTools → offline) → card rollback → Retry → card in correct column → single activity row in DB.
- **Overdue dot (9B-05):** Requires a deal with `next_action_date = today (Asia/Manila)` and confirming the orange dot appears on the pipeline card.

No regression was introduced on any previously-passing route — the build, TypeScript, and test suite are all clean.

---

## Residual Risks

1. **Migrations 017–020 unapplied on remote** — most critical release blocker. Code now fails closed if the column is missing, but RLS hardening (019) is absent until applied.

2. **No production-auth test pass this session** — all QA ran under DEV bypass. A single end-to-end login with real Supabase credentials is strongly recommended before go-live to confirm 9B-01/02/03 behave as expected.

3. **Google OAuth welcome gap (9B-06, deferred)** — new users who sign in via Google will land directly on `/dashboard/pipeline` without the "You're in." welcome screen and `beta_welcome_seen` stays false. Low probability during beta (email OTP is the primary path) but worth resolving post-launch.

4. **CSP uses `unsafe-inline`/`unsafe-eval`** — real but pre-existing. Not introduced by this diff. Separate future hardening task.

5. **Offline pipeline cache not re-verified** — Phase 9A did not test offline behavior; Phase 9C did not either. The retry fix (9B-04) does not affect offline path (which uses the sync-on-reconnect fetch, not persistStage toast retry).

6. **Deferred P2s** — 9B-14 (formatter drift) is the most likely to surface as a visible bug post-beta if unit prices change scale; 9B-19 (no requireUser helper) is the most likely to cause a security issue if a new API route is added carelessly.

---

## Recommended Release Decision

**CONDITIONAL SHIP** — all confirmed P1 blockers are fixed and the build is clean.

Required before deploy:
1. Apply migrations 017–020 to remote Supabase (`supabase db push`).
2. Complete one production-mode auth pass (real Supabase, no DEV bypass): OTP login → welcome screen renders → `beta_welcome_seen` flips → second login goes straight to pipeline.
3. Confirm `NEXT_PUBLIC_FREE_BETA_MODE=true` is set in Vercel environment variables.

Optional but recommended:
- Stage-move retry test under simulated offline (DevTools → Network → Offline).
- Confirm overdue dot shows for a deal with `next_action_date = today` in PH timezone.
