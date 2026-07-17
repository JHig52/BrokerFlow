# Phase 9B — Final Release-Blocking Review

**Branch:** `revamp/phase-6a` (merge base with `main`: `d61a1a4`)
**Date:** 2026-07-17
**Reviewer:** Claude Code (multi-angle `/code-review`, high effort: 8 finder angles → deduplication → verification pass)
**Scope:** Full revamp diff `main...revamp/phase-6a` — 143 files, +9,423 / −4,845 (excluding `package-lock.json`, `.superpowers/` artifacts)
**Mode:** Read-only. No code was modified.

---

## Verification Environment

| Check | Result |
|---|---|
| Working tree (`brokerflow` repo) | Clean — HEAD `ddefb0d` |
| `tsc --noEmit` | ✅ Exit 0 |
| `vitest run` | ✅ 44/44 tests, 5 files |
| `next build` (production) | ✅ Exit 0, `ƒ Proxy (Middleware)` registered |
| `next start` live header check | ✅ `Content-Security-Policy` served on `/`; foreign-origin `POST /api/deals` → **403** |
| Env vars (local) | All referenced vars present except `ADMIN_EMAILS` (admin gate fails closed — acceptable) |

Documents read: phase-2 visual system, phase-3 experience shape, phase-4 audit, phase-6A/6B/7/8/8.5A/8.5B handoffs, phase-9A QA report, both CLAUDE.md files.

---

## Findings

### Release-blocking (P1)

```
ID: 9B-01
SEVERITY: P1
CONFIDENCE: CONFIRMED (code-path verified; proxy behavior verified live at header level)
FILE AND LOCATION: src/proxy.ts:95 (authed /auth/* redirect) × src/app/auth/verify/VerifyForm.tsx:95
EVIDENCE: proxy.ts redirects any authenticated user on a path starting with "/auth" to /dashboard,
  with no exemption for /auth/welcome; the matcher covers /auth/welcome. VerifyForm pushes
  "/auth/welcome" AFTER supabase.auth.verifyOtp() succeeds — at which point @supabase/ssr
  (createBrowserClient, cookie-based) has already set session cookies, so the RSC navigation
  request hits the proxy authenticated.
IMPACT: The new one-time beta welcome screen is unreachable in production. beta_welcome_seen is
  never set, so /api/auth/welcome-check returns showWelcome=true on EVERY login, and VerifyForm
  routes to /auth/welcome (→ bounced to /dashboard) on every login — permanently discarding the
  sanitized `next` deep-link target (see 9B-02). Phase 9A QA saw the welcome page render only
  because the DEV_USER_ID bypass leaves `user` null in the proxy.
FAILURE PATH: Real user completes OTP → router.push("/auth/welcome") → RSC request carries new
  auth cookies → proxy: user && pathname.startsWith("/auth") → redirect /dashboard → welcome
  never renders → welcome-seen never POSTed → repeat forever.
RECOMMENDED CORRECTION: Exempt /auth/welcome (and keep /auth/callback semantics) from the
  authed-user redirect in src/proxy.ts, e.g. allowlist ["/auth/welcome"], or move the welcome
  gate server-side into the dashboard layout.
REQUIRED VERIFICATION: Production-mode (no DEV bypass) login with a real Supabase session:
  confirm welcome renders once, beta_welcome_seen flips true, second login goes straight to `next`.
DECISION: PENDING
```

```
ID: 9B-02
SEVERITY: P1
CONFIDENCE: CONFIRMED
FILE AND LOCATION: src/app/auth/welcome/page.tsx:13; src/app/auth/verify/VerifyForm.tsx:95
EVIDENCE: VerifyForm: `router.push(showWelcome ? "/auth/welcome" : next)` — `next` is used only
  on the non-welcome branch. Welcome page handleContinue hardcodes
  `router.push("/dashboard/pipeline")`.
IMPACT: First-login deep links are silently dropped (e.g. /auth/otp?next=/team/join/TOKEN — the
  broker/team invite flow — or a shared deal link). With 9B-01 unfixed this happens on every login.
FAILURE PATH: Logged-out user opens invite link → redirected to OTP with ?next= → verifies →
  showWelcome=true → /auth/welcome (no next param) → "Enter your pipeline" → lands on pipeline;
  invite/deep-link destination lost with no error.
RECOMMENDED CORRECTION: Forward `next` through the welcome route
  (`/auth/welcome?next=…`, re-sanitized with safeNext) and use it in handleContinue.
REQUIRED VERIFICATION: First-login with ?next=/team/join/<token> lands on the join page after the
  welcome screen.
DECISION: PENDING
```

```
ID: 9B-03
SEVERITY: P1
CONFIDENCE: HIGH (code confirmed; remote DB state inferred from CLAUDE.md — needs live check)
FILE AND LOCATION: supabase/migrations/017–020 vs remote DB; src/app/api/auth/welcome-check/route.ts:14-20; src/app/api/auth/welcome-seen/route.ts:11-16
EVIDENCE: CLAUDE.md states "Migrations 001–016 applied to remote Supabase"; 017–020 exist on disk
  (019_security_hardening.sql, 020_beta_welcome.sql are IN this diff). welcome-check destructures
  only `{ data }` (error ignored): a missing beta_welcome_seen column yields data=null →
  showWelcome=true always; welcome-seen's UPDATE then 500s.
IMPACT: Deploying this branch before applying 017–020 ships code against a schema that lacks
  beta_welcome_seen and the 019 RLS hardening (billing-column lock, invite-token fix,
  tenant-scoped inventory upsert) — the security migration's protections would not be in force.
FAILURE PATH: Vercel deploy precedes `supabase db push` → welcome-seen 500s (masked by
  .catch(() => {})) and, more materially, RLS hardening absent in production.
RECOMMENDED CORRECTION: Apply migrations 017–020 to the remote project before (or atomically
  with) deploy; add the migration step to the release checklist. Optionally make welcome-check
  fail closed (showWelcome=false) when the select errors.
REQUIRED VERIFICATION: `supabase migration list` against the remote project shows 001–020 applied
  before the production deploy is promoted.
DECISION: PENDING
```

```
ID: 9B-04
SEVERITY: P1
CONFIDENCE: CONFIRMED
FILE AND LOCATION: src/components/pipeline/PipelineBoard.tsx — persistStage catch/retry wiring (~line 227-231)
EVIDENCE: On PATCH failure the catch rolls the card back via setDeals and shows a toast whose
  Retry action calls `persistStage(id, stage, prevStage)` again. persistStage's success path only
  does `savedStages.current.set(id, stage)` + activity/celebration side effects — it never calls
  setDeals, and the optimistic move lives only in handleDragEnd.
IMPACT: After a successful Retry, the DB holds the new stage while the board still shows the old
  column — a silent UI/DB desync on the product's core surface. The stale card also corrupts the
  originalStage baseline for the next drag. This is a new regression introduced by the revamp's
  retry toast.
FAILURE PATH: Drag deal to new stage → PATCH fails (flaky mobile network — the target user base)
  → card rolls back + Retry toast → tap Retry → PATCH succeeds → card visibly stays in old
  column until a full refresh; user re-drags and generates a second stage-change activity.
RECOMMENDED CORRECTION: Re-apply the optimistic move in persistStage's success path (setDeals to
  the target stage), or perform the optimistic setDeals inside persistStage so drag and retry
  share one code path.
REQUIRED VERIFICATION: Simulate PATCH failure (offline devtools) → retry → confirm card lands in
  the target column and a single activity row is written.
DECISION: PENDING
```

```
ID: 9B-05
SEVERITY: P1
CONFIDENCE: CONFIRMED
FILE AND LOCATION: src/components/pipeline/PipelineBoard.tsx (overdueDealIds date comparison, ~line 81)
EVIDENCE: `today.setHours(0,0,0,0)` (local midnight) compared against
  `new Date(f.next_action_date) <= today`, where next_action_date is stored as a date-only
  "YYYY-MM-DD" string (interactions routes: `d.toISOString().split("T")[0]`). `new Date("YYYY-MM-DD")`
  parses as UTC midnight = 08:00 in the Philippines (UTC+8), which is > local midnight.
IMPACT: Deals whose next action is due TODAY never get the orange pipeline dot for the entire PH
  user base — directly contradicting the Phase 9B spec item "orange dot when next action is due
  today or overdue" (CLAUDE.md, checked off). The follow-ups drawer meanwhile shows the same deal
  as due "today", so the two surfaces disagree.
FAILURE PATH: Agent logs interaction with next action dated today → drawer lists it → pipeline
  card shows no dot → agent triaging from the board misses today's follow-up.
RECOMMENDED CORRECTION: Parse date-only strings as local dates (e.g. split and construct
  new Date(y, m-1, d)) or compare "YYYY-MM-DD" strings lexicographically against today's local
  date string.
REQUIRED VERIFICATION: Unit test with next_action_date = today (Asia/Manila) asserting the deal id
  is in overdueDealIds; visual check of the dot.
DECISION: PENDING
```

### Non-blocking (P2)

```
ID: 9B-06
SEVERITY: P2
CONFIDENCE: CONFIRMED
FILE AND LOCATION: src/app/auth/callback/route.ts:15-16
EVIDENCE: After exchangeCodeForSession, the route redirects straight to `${origin}${next}` and
  never consults /api/auth/welcome-check.
IMPACT: Google OAuth sign-ins skip the beta welcome screen entirely; onboarding diverges by auth
  method and beta_welcome_seen stays false for OAuth users (stale state for any future logic
  keyed on it). If such a user later logs in via email OTP, they get the "first time" welcome
  long after onboarding.
FAILURE PATH: New user → "Continue with Google" → callback → pipeline; never sees "You're in."
RECOMMENDED CORRECTION: Route the welcome decision through one shared post-login boundary (e.g.
  the callback route checks the flag server-side, or move the gate into the dashboard layout).
REQUIRED VERIFICATION: Google sign-in on a fresh account shows the welcome screen once.
DECISION: PENDING
```

```
ID: 9B-07
SEVERITY: P2
CONFIDENCE: CONFIRMED
FILE AND LOCATION: src/lib/subscription.ts:4 (FREE_DEAL_LIMIT now unused); src/app/api/deals/[id]/duplicate/route.ts (25 deleted lines); brokerflow/CLAUDE.md monetization note
EVIDENCE: The diff deleted the FREE_DEAL_LIMIT enforcement from the duplicate route; the deals
  POST route has no cap; a repo-wide grep shows FREE_DEAL_LIMIT referenced only at its definition.
  CLAUDE.md/subscription.ts claim unsetting NEXT_PUBLIC_FREE_BETA_MODE "instantly restores real
  per-user gating" — for deal limits this is now false: the server-side enforcement is gone, not
  dormant.
IMPACT: No effect during beta. Post-beta, flipping the flag restores plan resolution but the free
  tier fails open (unlimited deals) with no error, no test, and documentation asserting otherwise.
FAILURE PATH: Beta ends → flag unset → free users create/duplicate unlimited deals.
RECOMMENDED CORRECTION: Either delete FREE_DEAL_LIMIT too and amend the CLAUDE.md rollback claim
  to say server-side caps must be re-implemented, or keep the enforcement behind the plan check.
REQUIRED VERIFICATION: Documented decision recorded before beta exit.
DECISION: PENDING
```

```
ID: 9B-08
SEVERITY: P2
CONFIDENCE: CONFIRMED
FILE AND LOCATION: src/app/dashboard/deals/[id]/DealDetailView.tsx:141 (Back button)
EVIDENCE: `if (window.history.length > 1) router.back(); else router.push("/dashboard/pipeline")`.
  history.length counts prior same-tab entries including cross-origin ones.
IMPACT: A deep link to a deal opened in a tab with existing history (email, Viber, notification)
  makes Back navigate OUT of the app (e.g. back to Gmail) instead of to the pipeline. The
  pre-revamp hardcoded Link always landed in-app.
FAILURE PATH: Agent taps deal link in Viber → reads deal → taps ← → dropped back into Viber.
RECOMMENDED CORRECTION: Track in-app navigation (e.g. a sessionStorage flag or referrer check on
  document.referrer origin) and only router.back() when the previous entry is in-app.
REQUIRED VERIFICATION: Open a deal URL from an external page; Back lands on /dashboard/pipeline.
DECISION: PENDING
```

```
ID: 9B-09
SEVERITY: P2
CONFIDENCE: CONFIRMED (mechanism); occurrence window bounded by 5-min refetch cadence
FILE AND LOCATION: src/components/ui/Sheet.tsx:243 (focus-trap effect deps [open, onClose]); src/components/layout/FollowUpDrawer.tsx (inline onClose for QuickLogSheet)
EVIDENCE: The focus-trap effect unconditionally calls `(first ?? panel)?.focus()` on every run and
  re-runs whenever onClose changes identity. FollowUpDrawer passes
  `onClose={() => setQuickLogDeal(null)}` inline; DashboardDataProvider's
  setInterval(fetchFollowUps, 5 min) re-renders it, minting a new onClose.
IMPACT: While typing a quick-log note, a background followUps refetch yanks focus from the
  textarea back to the first type pill — lost keystrokes mid-entry.
RECOMMENDED CORRECTION: Drop onClose from the focus effect deps (keep it in a ref), or require
  stable callbacks; memoize the FollowUpDrawer handler.
REQUIRED VERIFICATION: Open quick-log sheet, trigger a followUps refetch, confirm focus stays.
DECISION: PENDING
```

```
ID: 9B-10
SEVERITY: P2
CONFIDENCE: PLAUSIBLE
FILE AND LOCATION: src/components/layout/FollowUpDrawer.tsx:67 (dismiss() setTimeout)
EVIDENCE: `window.setTimeout(() => { onSnooze(id); setExitingIds(...) }, 200)` — id never stored,
  never cleared, no effect cleanup.
IMPACT: Unmount or close within the 200 ms window fires setState on a stale tree and calls
  onSnooze for a row that may already be gone (React warning, wasted work; snooze double-fire on
  rapid taps).
RECOMMENDED CORRECTION: Store timeout ids and clear them on unmount/close.
REQUIRED VERIFICATION: Rapid snooze + immediate route change produces no console warning.
DECISION: PENDING
```

```
ID: 9B-11
SEVERITY: P2
CONFIDENCE: CONFIRMED
FILE AND LOCATION: src/app/_landing-page.tsx:611 ("Push notification daily at 8 AM")
EVIDENCE: The only push mechanism is supabase/functions/check-followups sending via Expo Push to
  profiles.expo_push_token; grep shows expo_push_token is referenced ONLY in that Edge Function —
  no code path in the web app ever registers a token, and there is no service worker / web-push.
  The Expo mobile app has not shipped (CLAUDE.md: mobile built after web; Phase 8 device testing
  unchecked).
IMPACT: A landing-page product claim no beta signup can experience — every user acquired through
  this page is web-only. Materially misleading marketing copy at launch.
FAILURE PATH: User joins beta expecting the 8 AM push → never receives one.
RECOMMENDED CORRECTION: Change the bullet to describe the in-app follow-ups drawer/command
  center ("Stale deals surface every morning"), or ship web push first.
REQUIRED VERIFICATION: Copy review of all landing feature bullets against shipped behavior.
DECISION: PENDING
```

```
ID: 9B-12
SEVERITY: P2 (documentation accuracy — favorable to release)
CONFIDENCE: CONFIRMED (verified live)
FILE AND LOCATION: docs/revamp/phase-9a-qa-report.md §11; /Users/jameshiguit/BrokerFlow/CLAUDE.md self-review rule; phase-6B §5 / phase-7 §9 handoffs
EVIDENCE: These docs claim "src/middleware.ts missing — CSP not running (Next.js only loads
  middleware.ts)". Next.js 16 renamed the convention: src/proxy.ts with `export async function
  proxy` IS loaded — the production build prints "ƒ Proxy (Middleware)", and a live `next start`
  check served the full CSP header and returned 403 to a foreign-origin API POST.
IMPACT: The QA report's most serious "known issue" misstates reality in the safe direction: CSP,
  origin guard, and the /dashboard auth gate ARE active. However the nuance stands: the CSP uses
  'unsafe-inline'/'unsafe-eval' (no nonce) — a nonce-based CSP was never implemented anywhere.
  Risk: a future session "fixes" the phantom issue by renaming proxy.ts → middleware.ts, which
  would BREAK it on Next 16.
RECOMMENDED CORRECTION: Correct the three docs and the parent CLAUDE.md rule (Next 16 = proxy.ts);
  track "harden CSP beyond unsafe-inline" as a real, separate item.
REQUIRED VERIFICATION: None further — verified live this session.
DECISION: PENDING
```

```
ID: 9B-13
SEVERITY: P2
CONFIDENCE: CONFIRMED (absence verified)
FILE AND LOCATION: src/app/page.tsx:22 (alternates.canonical "/"); src/app/layout.tsx (no metadataBase)
EVIDENCE: No metadataBase anywhere in src/; no og:image / twitter image. Custom domain is not yet
  connected (Phase 8 open item), so relative canonical/OG URLs resolve to the deployment URL
  (*.vercel.app).
IMPACT: Social shares render without a preview image; canonical may point at the vercel.app
  domain once a custom domain exists — split SEO signals for the landing page the revamp just
  invested in.
RECOMMENDED CORRECTION: Set metadataBase from NEXT_PUBLIC_APP_URL and add an OG image when the
  domain lands.
REQUIRED VERIFICATION: View-source of production `/` shows absolute canonical + og:image on the
  final domain.
DECISION: PENDING
```

```
ID: 9B-14
SEVERITY: P2
CONFIDENCE: CONFIRMED
FILE AND LOCATION: Money formatting: src/app/dashboard/contacts/[id]/page.tsx:10, src/components/deals/CommissionCalc.tsx:24+44, src/components/pipeline/TurnedOverCelebration.tsx:24, src/app/dashboard/inventory/page.tsx:155+180, src/components/pipeline/PipelineBoard.tsx:43 — vs formatPhp in src/types/plans.ts:87
EVIDENCE: Five-plus local ₱ formatters; some take centavos, some pesos; the two compact
  formatters even diverge visibly (PipelineBoard "₱3.1M" vs inventory "₱3.10M").
IMPACT: The centavo/peso convention drifts per file — precisely the class of 100× money-display
  bug CLAUDE.md's integer-centavo rule exists to prevent; any presentation change needs 5+ edits.
RECOMMENDED CORRECTION: Extend src/types/plans.ts with formatPhp + a compact variant; migrate
  call sites.
REQUIRED VERIFICATION: Grep shows one ₱ formatter family; snapshot the two compact call sites.
DECISION: PENDING
```

```
ID: 9B-15
SEVERITY: P2
CONFIDENCE: CONFIRMED
FILE AND LOCATION: Helper duplication cluster — daysAgo/timeAgo ×4 (BrokerView, BrokerDashboard, contacts/[id], inventory) vs src/lib/interactionDisplay.tsx relativeTime; initials() ×4 (contacts list/detail, BrokerDashboard, AddDealModal); QuickLogSheet.tsx:7 re-declares the interaction-type union + labels that src/lib/interactionDisplay.tsx documents as the single source
EVIDENCE: Verified by grep this session; interactionDisplay's header comment explicitly promises
  a single source for type order/labels, which QuickLogSheet bypasses.
IMPACT: Relative-time wording and avatar initials render inconsistently across surfaces; adding a
  seventh interaction type silently omits it from the quick-log sheet, whose local union can
  drift from what POST /api/deals/[id]/interactions accepts.
RECOMMENDED CORRECTION: Consolidate on interactionDisplay + a shared initials/time helper in
  src/lib.
REQUIRED VERIFICATION: Grep for local re-declarations after consolidation.
DECISION: PENDING
```

```
ID: 9B-16
SEVERITY: P2
CONFIDENCE: CONFIRMED
FILE AND LOCATION: src/components/billing/BillingView.tsx + src/app/dashboard/settings/billing/* (orphaned but restyled); src/app/dashboard/pipeline/loading.tsx (only route not on the shared Skeleton primitive); PipelineBoard everFiltered effect-latch (:130)
EVIDENCE: The only remaining reference to settings/billing is a nav test; BillingView was both
  migrated to design tokens AND given a freeBetaMode early-return, leaving the full billing UI
  doubly unreachable. pipeline/loading.tsx hand-rolls animate-pulse divs while ~10 sibling routes
  use Skeleton. everFiltered is synced from four filter states via useEffect solely to gate a
  card animation.
IMPACT: Maintenance is being spent keeping dead surfaces in sync with the live design system; the
  most-viewed page's skeleton will drift from the shared primitive; the animation latch breaks
  silently when a fifth filter is added.
RECOMMENDED CORRECTION: Delete the billing route (recoverable from git) per the "orphaned, not
  deleted" policy decision — or consciously reaffirm that policy and skip restyling it in future
  sweeps; migrate pipeline/loading.tsx to Skeleton; set the latch in the filter handlers.
REQUIRED VERIFICATION: Build + nav test after removal/migration.
DECISION: PENDING
```

```
ID: 9B-17
SEVERITY: P2
CONFIDENCE: CONFIRMED
FILE AND LOCATION: src/app/_landing-page.tsx — entirely "use client" (738 lines, :1); stage hex colors re-hardcoded (:13 and ~:524-582) after this same diff centralized stage colors into --stage-<id> CSS vars; Command-Center demo rows duplicated between hero (~:433) and tab panel (~:625)
EVIDENCE: Only two useState values (mobile menu, feature tab) need client interactivity; the
  STAGES color field was deliberately removed from src/types/deals.ts in this diff yet the
  landing page reintroduces a third hex source; the three demo rows are hand-copied with wording
  micro-variants.
IMPACT: The highest-bounce page ships its whole marketing tree as hydrated JS on mobile; the
  marketing pipeline palette will silently drift from the product's the next time tokens are
  retuned; demo-row edits must be made twice.
RECOMMENDED CORRECTION: Server component + small client leaves; reference the --stage-* vars;
  hoist the rows into one array.
REQUIRED VERIFICATION: Bundle-size check; visual parity at 375/768px.
DECISION: PENDING
```

```
ID: 9B-18
SEVERITY: P2
CONFIDENCE: CONFIRMED
FILE AND LOCATION: src/components/contacts/ContactActivityTimeline.tsx:36 (client useEffect fetch); src/app/api/contacts/[id]/interactions/route.ts:18 (serial ownership pre-check); src/components/pipeline/DealCard.tsx (no memo on search-keystroke re-render path)
EVIDENCE: The contact-detail server component already queries Supabase with userId in scope, yet
  the timeline re-fetches client-side post-hydration; the interactions route runs two sequential
  DB round-trips where the second is already user-scoped; DealCard/Column are un-memoized while
  PipelineBoard filters per keystroke and the diff threads a new animateEntrance prop through
  the same path.
IMPACT: Extra full round-trip + skeleton flash on every contact open; ~2× endpoint latency on
  mobile connections; keystroke input lag on low-end Android with 15+ deals (the target market).
RECOMMENDED CORRECTION: Fetch the timeline server-side via Promise.all with the existing queries;
  parallelize or drop the pre-check (keep 404 semantics via the scoped query); React.memo +
  useCallback on the card path.
REQUIRED VERIFICATION: Network tab shows one document request for contact detail; input-latency
  profile on the board.
DECISION: PENDING
```

```
ID: 9B-19
SEVERITY: P2
CONFIDENCE: CONFIRMED (pattern extent verified by finder; new routes continue it)
FILE AND LOCATION: src/lib/auth.ts (resolveUserId only); ~51 inlined 401 blocks, ~36 copy-pasted `.eq("user_id", userId)` ownership checks, incl. the new welcome-seen and contacts/[id]/interactions routes
EVIDENCE: No shared requireUser/ownership helper exists; the two routes added by this diff
  copy the inline pattern rather than introducing one.
IMPACT: Nothing structurally forces the ownership filter on the next route — a single omission is
  an IDOR. (No such omission was found in this diff; RLS provides a second layer once migration
  019 is applied — see 9B-03.)
RECOMMENDED CORRECTION: Introduce a requireUser() helper and a scoped-query convention; adopt in
  new routes first.
REQUIRED VERIFICATION: Lint rule or review checklist item for new API routes.
DECISION: PENDING
```

---

## False-positive risks

- **9B-01** rests on Next.js middleware intercepting client-side RSC navigations with fresh cookies. This is standard App Router behavior and the cookie-based client (`createBrowserClient`) is confirmed, but it was not exercised against real Supabase auth in this session (dev bypass masks it). If some timing quirk let the first navigation through, the impact would drop from "every login" to "intermittent" — the correction is identical either way.
- **9B-03**'s premise (migrations 017–020 unapplied) comes from CLAUDE.md's "001–016 applied" line, which may itself be stale. Verify against the live project before acting.
- **9B-09**'s user-visible harm requires the 5-minute refetch to coincide with an open sheet — mechanically certain, probabilistically occasional.
- **9B-11** would be a false positive only if an unshipped mobile app is imminent at launch; nothing in the repo indicates that.

## Residual risks

- CSP allows `unsafe-inline`/`unsafe-eval` — functional but weak; the phantom "middleware not loaded" issue (9B-12) hid this real hardening gap.
- No automated tests cover the P1 surfaces: welcome flow, persistStage failure/retry, or the overdue-dot date math (release-critical coverage gap; the 44 passing tests are tokens/contrast/UI units).
- Offline pipeline cache + sync (Phase 2 feature) was not re-verified after the board rewrite; QA 9A did not test offline either.
- LemonSqueezy webhook, GCash flows, and billing remain orphaned-but-deployed; they were not exercised (dormant by design).
- `ADMIN_EMAILS` is unset locally — admin GCash verify fails closed; confirm intended state in production env.

## Unverified areas

- Live production/Vercel environment variables (notably `NEXT_PUBLIC_FREE_BETA_MODE=true` must be set in prod or the app silently reverts to real plan gating with all upgrade UI deleted).
- Remote Supabase migration state and RLS behavior against real multi-user data (9B-03).
- Real email OTP delivery, Google OAuth end-to-end, and the production welcome flow (9B-01) — all masked by the dev bypass in QA 9A.
- Expo/Android device behavior (Phase 8 open item).
- Browser screenshots were not retaken this session; visual QA relies on the Phase 9A report, which was thorough on rendering but ran entirely under the dev bypass.

## Recommended release decision

**HOLD — fix the five P1s, then ship.** All five are small, well-localized corrections:
9B-01/02 (proxy exemption + forward `next`), 9B-03 (apply migrations 017–020 before deploy — a
release-process step, not a code change), 9B-04 (re-apply optimistic move on retry success),
9B-05 (local-date parse for the overdue dot). Nothing found is architectural; no P0 security
exposure or data-loss path exists (RLS hardening lands with 9B-03). After those fixes, one
production-mode auth pass (real Supabase, no dev bypass) covering login → welcome → deep-link
`next` → stage-move retry would clear the branch for beta release.

The Phase 9A "zero defects" verdict was honest about what it tested but structurally blind to
auth-boundary behavior (dev bypass) and timezone-dependent date math; its headline "known issue"
(middleware not loaded) is factually wrong in the favorable direction — the security layer is
live (verified this session).
