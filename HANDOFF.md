# BrokerFlow — Engineering Handoff

**Audience:** an engineer joining with zero prior context who needs to ship a safe PR today.
**Audit date:** 2026-07-29 · **Commit:** `d1cba46` · **Branch:** `main`

BrokerFlow is a lead-and-pipeline CRM for independent Philippine real estate agents. Closed free beta, ~10 registered users, ~25 live deals, ~23 contacts. Single maintainer. It is small, it works, and it is deployed to real users holding real client PII.

---

## If you only read one section, read this

**Row-level security is not what protects your users' data. Thirty-seven hand-written API routes are.**

Every table has RLS enabled with sane owner-scoped policies. You will read those policies and conclude tenant isolation is enforced by the database. It is not, in the running app. Every route in `src/app/api/**` calls `createAdminClient()` — the Supabase **service-role** client, which bypasses RLS entirely — and then re-implements ownership by hand:

```ts
const admin = await createAdminClient();   // RLS is now OFF
const { data } = await admin
  .from("deals")
  .select(DEAL_SELECT)
  .eq("user_id", userId);                  // ← this line is the ONLY thing
                                           //   keeping agents out of each
                                           //   other's client records
```

Consequences you must internalize before touching `src/app/api`:

1. **A forgotten `.eq("user_id", userId)` is a full cross-tenant data breach**, not a bug caught by a policy. Twelve routes carry exactly one ownership filter — there is no margin.
2. **RLS policies are a backstop that is never exercised in production.** Do not assume a policy change is load-bearing, and do not assume it will save you.
3. **There are zero tests on any of these 37 routes.** Statement coverage across `src/` is **4.66%**. The tested 4.66% is pure functions — commission math, date formatting, contrast ratios. The layer enforcing multi-tenant isolation has no automated verification of any kind.
4. **`main` auto-deploys to production on push.** No CI, no required review, no status checks. Your merge is a deploy.

Everything else in this document is secondary to that. If you add a route, copy an existing one *including its ownership filter*, and read it twice.

---

## 1. Architecture Overview

### Shape

Next.js **16.2.7**, App Router, React 19. TypeScript strict. ~15,600 lines across 177 `.ts`/`.tsx` files in `src/`. Tailwind v4. No state library — React context plus `fetch`.

```
src/
  proxy.ts                  ← middleware (see note below)
  app/
    (public)                page.tsx, privacy, terms, _landing-page.tsx
    auth/                   otp, verify, welcome, callback
    dashboard/              pipeline, contacts, deals/[id], inventory,
                            team, settings, broker, admin/gcash
    api/                    37 route handlers — the entire backend
  components/               52 client components, ui/ is the design-system layer
  lib/
    supabase/client.ts      browser client (3 callers, auth only)
    supabase/server.ts      createClient (user ctx) + createAdminClient (service role)
    auth.ts                 resolveUserId() — the auth helper
    rate-limit.ts, validate.ts, api-error.ts, audit.ts, subscription.ts
  types/                    hand-maintained; NOT generated from the DB schema
supabase/
  migrations/               25 SQL files, applied in order
  functions/check-followups Deno edge function
```

### `src/proxy.ts` is the middleware

Next.js 16 renamed `middleware.ts` → `proxy.ts`. If you go looking for `middleware.ts` you will not find it and may conclude there is no middleware. There is. It does three things:

1. **Origin guard** on `/api/*` (except `/api/webhooks/*`) — rejects requests whose `Origin` header doesn't match `NEXT_PUBLIC_APP_URL` or localhost. Verified working in production (returns 403). Note it only fires *when an `Origin` header is present*; a curl or server-to-server client that omits it passes through. That's deliberate (webhooks) but means the guard is CSRF defense, not authentication.
2. **CSP header** — see the security note in §7.
3. **Session refresh + route protection** for `/dashboard` and `/checkout`.

### Server actions: there are none

Zero `"use server"` directives in the codebase. **All mutations go through `fetch()` to `/api/*` route handlers.** This is consistent and you should keep it that way — mixing in server actions would create two auth paths where there is currently one.

### The two Supabase clients

| Helper | File | RLS | Used by |
|---|---|---|---|
| `createClient()` (browser) | `lib/supabase/client.ts` | on | 3 files, auth only (`OtpForm`, `VerifyForm`, `SignOutButton`) |
| `createClient()` (server) | `lib/supabase/server.ts` | on | 7 files — **only ever to answer "who is this user?"** |
| `createAdminClient()` | `lib/supabase/server.ts` | **OFF** | 45 files — every API route, most dashboard pages |

The pattern throughout is: use the user-context client to identify the caller, then use the admin client to do the actual work with a manual `.eq()` filter. Consistent, and the reason §"If you only read one section" exists.

### Auth

`lib/auth.ts` exposes `resolveUserId()`. It is the documented single source of truth, and its own comment says the `DEV_USER_ID` bypass "lives ONLY here so it can't drift per-route."

**It has already drifted.** `src/app/dashboard/pipeline/page.tsx:6-14`, `src/app/dashboard/layout.tsx:10`, and `src/proxy.ts` each re-implement the dev-bypass check inline instead of calling the helper. Not currently exploitable — the bypass is hard-gated to `NODE_ENV === "development"` in all four copies — but it is four places to get right instead of one. Consolidating them is a good, contained first PR.

Auth methods: Supabase email OTP + Google OAuth. Sessions are cookie-based via `@supabase/ssr`.

---

## 2. The core data flow — pipeline (read this before touching the board)

This is the product's spine and where you will land first.

**Initial render (server):**
`dashboard/pipeline/page.tsx` → resolves userId inline → `createAdminClient()` → `deals` filtered by `user_id`, `deleted_at IS NULL`, `archived_at IS NULL` (via `lib/deals/activeDealsFilter.ts`) → maps DB rows to the `Deal` view type → passes as `initialDeals` prop to `<PipelineBoard>`.

**Field mapping happens here and is lossy on purpose.** `buyer_name` → `clientName`; `unit_no` + `project` collapse into a single `property` string; **`unit_price` is divided by 100** — prices are stored as integer centavos in Postgres and shown as pesos in the UI. If you touch money, respect that boundary or you will be off by 100×.

**Interaction (client):** `PipelineBoard.tsx` holds `deals` in `useState`, seeded from the server prop. Drag-and-drop via `@dnd-kit`.

**Stage change** is optimistic-with-rollback:
1. `setDeals` immediately to the new stage.
2. `PATCH /api/deals/{id}` with the new stage.
3. On success → `POST /api/deals/{id}/activity` to write the timeline entry.
4. On failure → `setDeals` back to `rollback` stage, toast with Retry.

**Refresh:** no realtime subscriptions anywhere. `PipelineBoard` re-fetches `/api/deals` on certain events; `DashboardDataProvider` polls `/api/followups` every 5 minutes for the notification bell.

### Two silent-failure traps in this path

- `dashboard/pipeline/page.tsx:38` — `if (error || !data) return []`. A database error renders as **"you have no deals"** with no error surfaced. Commit `6de4e32` fixed exactly this class of bug for inventory and follow-ups; the pipeline page was missed. `DashboardDataProvider` does it correctly (`errorBell` state) — copy that pattern.
- `api/deals/route.ts` POST — if contact creation fails, `newContact` is undefined and the deal is silently created with a null `contact_id`, orphaned from the CRM layer. No error, no log.

---

## 3. Local Setup

### Can a new hire clone and run one command? **No.** Budget 20 minutes.

```bash
git clone https://github.com/JHig52/BrokerFlow.git
cd BrokerFlow/brokerflow      # note: the app is in a nested subdirectory
npm install
cp .env.example .env.local    # then fill in values — see below
npm run dev
```

**Friction you will hit, in order:**

1. **The repo root is not the app root.** `BrokerFlow/` contains a second, unrelated `package.json` and `node_modules`. The Next.js app is `BrokerFlow/brokerflow/`. Nothing signposts this.
2. **You cannot self-serve credentials.** `.env.example` now exists (added by this audit) and documents all 11 variables, but the Supabase URL/keys must come from the maintainer. **`vercel env pull` will not help — the Vercel `development` environment has zero variables defined.** Everything lives in Production/Preview only.
3. **`npx tsc --noEmit` fails on a fresh checkout** with 6 phantom errors in `.next/dev/types/*`. These are stale generated artifacts, not real errors. `rm -rf .next` clears it. Source is clean.
4. **There is no `npm run typecheck` script.** `package.json` has `dev`, `build`, `start`, `lint`, `test` only.
5. **No local Supabase.** `supabase/config.toml` is the untouched CLI scaffold (`site_url = http://127.0.0.1:3000`, `minimum_password_length = 6`) and does **not** reflect production auth config. Development points at the shared production database. Treat every local write as a production write.

**`DEV_USER_ID`** skips login entirely and treats every request as that user. Only honoured when `NODE_ENV=development` (`lib/auth.ts` logs a `[SECURITY]` error and ignores it otherwise). Handy; also the reason the auth path has four implementations.

---

## 4. GitHub Conventions & CI

`JHig52/BrokerFlow` · private · single collaborator (`JHig52`, admin) · default branch `main`.

**There is no CI.** No `.github/workflows/`, no Actions secrets, no CODEOWNERS. Lint, typecheck, and tests run only when someone runs them locally.

**There is no branch protection, and it cannot be enabled.** The repo is private on a GitHub Free plan; the branch-protection and rulesets APIs both return `403 — Upgrade to GitHub Pro or make this repository public`. Force-push to `main` is unrestricted. This is a plan limitation, not a misconfiguration — but the effect is real.

**`main` is Git-connected to Vercel and auto-deploys to production on push.** Combined with the above: a direct push to `main` reaches real users with no review, no test run, and no way to block it. Verified — the current production deployment is 4 minutes old and matches `d1cba46`.

**Branches.** Three exist. Both non-`main` branches are **0 commits ahead** of `main` — fully merged, nothing to lose:

| Branch | Last commit | vs `main` |
|---|---|---|
| `main` | 2026-07-29 | — |
| `release` | 2026-07-17 (12d) | 0 ahead, 3 behind |
| `revamp/phase-6a` | 2026-07-17 (12d) | 0 ahead, 32 behind |

Zero open PRs. Nothing stale is blocking anything.

**Access looks clean.** One collaborator, who is the owner. Nothing unexplained. Worth noting the local `gh` CLI is authenticated as `yukonbru0awler8h0` while the repo owner is `JHig52` — confirm these are both you before assuming the access list is complete.

**Commit conventions** are consistently Conventional Commits with a scope (`fix(security):`, `feat(pipeline):`, `chore(dev):`). Follow that.

**Stale working-tree artifact:** `.claude/worktrees/inventory-contacts-phase2/` is an abandoned worktree directory, unregistered with git (`git worktree list` shows only the main checkout). It was polluting lint output until this audit added `.claude/**` to the ESLint ignores. Safe to delete manually.

---

## 5. Vercel / Deployment

Project `brokerflow` · org `yukonbru0awler8h0s-projects` · Node 24.x · framework preset Next.js, build settings default and matching the repo.

**Production:** `https://brokerflow-two.vercel.app`. **No custom domain** — zero domains configured on the account. The product is publicly reachable only via the `.vercel.app` URL, and `NEXT_PUBLIC_APP_URL` must match it exactly or the origin guard 403s every browser API call.

**Deployment health is good.** Last 19 deployments all `● Ready`, 35–57s builds, no failed or stuck deploys. Nothing to clean up.

### The two findings that matter here

**Functions execute in `iad1` (Washington DC). The database is in `ap-southeast-1` (Singapore).**
Confirmed from response headers: `x-vercel-id: sin1::iad1::...`. A Manila user's request hits the Singapore edge, is routed to a function in Virginia, which queries a database back in Singapore. That's two Pacific crossings per query, ~200-250ms of pure round-trip latency added to every API call, for a product whose entire user base is in one country ~2,300km from the database. Setting the function region to `sin1` is a one-setting change with a large, measurable payoff. *(Production setting — not changed by this audit.)*

**Preview deployments share production's service-role key.**
`SUPABASE_SERVICE_ROLE_KEY` is defined for **both Preview and Production**, and both point at the same Supabase project. So: any preview build, from any branch, holds a key that bypasses RLS on the live database containing real client PII — and preview URLs are reachable by anyone who has the link. There is no staging database. Every preview deploy reads and writes production data.

### Environment variable audit

| Variable | Production | Preview | Development |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | ✅ | ❌ |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | ✅ | ❌ |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | ⚠️ same as prod | ❌ |
| `NEXT_PUBLIC_APP_URL` | ✅ | ✅ | ❌ |
| `NEXT_PUBLIC_FREE_BETA_MODE` | ✅ | ✅ (separate entry) | ❌ |
| `NEXT_PUBLIC_SUPPORT_WHATSAPP` | ✅ | ✅ | ❌ |
| `NEXT_PUBLIC_LEMONSQUEEZY_CHECKOUT_URL` | ✅ | ✅ | ❌ |
| `LEMONSQUEEZY_WEBHOOK_SECRET` | ✅ | ✅ | ❌ |
| **`ADMIN_EMAILS`** | ✅ | **❌ missing** | ❌ |

- **`ADMIN_EMAILS` is Production-only.** `/dashboard/admin/gcash` and `/api/admin/gcash-verify` gate on it. On preview deploys it's undefined, so admin access silently fails closed — meaning **the admin surface is untestable on preview**. Fails safe, but you cannot verify admin changes before they hit production.
- **Development environment is completely empty.** `vercel env pull` returns nothing. This is the #1 onboarding blocker (§3).
- `NEXT_PUBLIC_FREE_BETA_MODE` has independent Production and Preview entries and can drift silently between them.
- Nothing looks stale or duplicated otherwise. No values that obviously want to be Marketplace-managed — the Supabase integration is wired by raw env vars rather than the Vercel Supabase Marketplace integration, which would rotate keys automatically. Worth considering, not urgent.

No `vercel.json` / `vercel.ts`. No redirects or rewrites configured. Security headers come from `next.config.ts` and `src/proxy.ts` and are **confirmed live in production** (HSTS, `X-Frame-Options: DENY`, `nosniff`, Permissions-Policy, CSP all present on the response).

---

## 6. Supabase / Data Model

Project `bzrwdvwjaymjydvwkenm` · `ACTIVE_HEALTHY` · Postgres 17.6 · region `ap-southeast-1` (Singapore).

### Every table: purpose, RLS, and who touches it

RLS is enabled on all 15 public tables. Remember §"If you only read one section": in practice the app reaches all of these through the service-role client, so the "written by" column describes the *actual* enforcement path.

| Table | Rows | Purpose | Policy | Read/written by |
|---|---|---|---|---|
| `deals` | 25 | **The spine.** One row per deal, 8 pipeline stages. Prices in centavos. | owner: `user_id = auth.uid()` | `api/deals/*`, pipeline + deal-detail pages |
| `deal_activity` | 103 | Append-only timeline per deal (stage changes, notes) | owner: `user_id` | `api/deals/[id]/activity` |
| `deal_documents` | 52 | Document checklist, adapts to financing type | via parent deal's `user_id` | `api/deals/[id]/documents` |
| `contacts` | 23 | CRM records. Auto-created on deal creation if phone doesn't match | owner: `user_id` | `api/contacts/*` |
| `interactions` | 4 | Calls/visits/messages log against a contact | owner: `user_id` | `api/contacts/[id]/interactions` |
| `profiles` | 10 | Per-user settings + unlock/billing flags | owner: `id = auth.uid()` | `api/profile`; billing cols guarded by trigger |
| `projects` | 4 | Inventory: developer project | owner: `user_id` | `api/projects/*` |
| `lot_categories` | 3 | Inventory: lot types within a project | via parent project's `user_id` | `api/projects/[id]/lot-categories` |
| ~~`inventory_legacy`~~ | — | **DROPPED 2026-08-04** by migration 027. Both rows archived to `~/BrokerFlow-backups/inventory_legacy_archive_2026-07-30.sql` (outside the repo — one row held another user's client note). | — | — |
| `broker_invites` | 5 | Agent → broker invite tokens | owner: `agent_user_id` (fixed in 023) | `api/broker/invite` |
| `broker_agent_links` | 0 | Broker ↔ agent relationships | broker manages, agent reads own | `api/broker/agents` |
| `team_invites` | 1 | Team invite tokens | owner: `owner_user_id` | `api/team/invite/*` |
| `subscriptions` | 1 | LemonSqueezy subscription state | owner read + service-role write | `api/billing/*`, LS webhook |
| `audit_events` | 0 | Security audit log | **RLS on, zero policies — fail-closed by design** | `lib/audit.ts` (service role only) |
| `beta_codes` / `beta_redemptions` | 1 / 0 | Beta access codes | **RLS on, zero policies — fail-closed by design** | `api/beta/redeem` (service role only) |

**Leave the three zero-policy tables alone.** `audit_events`, `beta_codes`, `beta_redemptions` show up in `get_advisors(security)` as `rls_enabled_no_policy` INFO findings. That is intentional and documented — migration 025 added table `COMMENT`s explaining it, and the comments are live in the database. Zero policies with RLS on means *nobody except the service role can touch it*, which is exactly right for an audit log. Adding a policy here would weaken security, not improve it.

**`inventory_legacy` is gone (migration 027, applied 2026-08-04).** It had a genuine RLS hole — its `Authenticated insert inventory` policy was `WITH CHECK (auth.uid() IS NOT NULL)`, letting any signed-in user insert a row attributed to anyone; because permissive policies are OR'd, that defeated the stricter `owner full access` policy beside it. Dropping the table closed the hole and removed 6 overlapping policies and 8 unused indexes with it.

> **Correction (2026-07-29, post-audit).** The original audit recorded this table as having **1 disposable test row**. Direct `count(*)` shows **2**, and the second is **another beta user's real business record** — `mariano.drey9194@gmail.com`, Greenfield / Trava, house-and-lot, status `sold`, `price = 4134234200` centavos (₱41,342,342.00), with a free-text note about their client. Dropping this table on the "just one test row" premise would have destroyed it.
>
> Several other counts in the table above were also stale (`deal_activity` 51→103, `broker_invites` 1→5, `subscriptions` 0→1, `beta_codes` 0→1) — they appear to have come from Postgres planner statistics rather than `count(*)`. **Treat every figure in this document as unverified and re-query before acting on it**, especially before anything destructive.

### Migrations — 27 applied, history reconciled 2026-08-04

All 27 migrations are applied in order and the tracking table now agrees with the filenames:

```
… 022, 023, 024, 025, 026, 027
```

**The drift described in the original audit is fixed.** 023–025 had been applied through the Supabase MCP `apply_migration` tool, which stamps timestamp versions (`20260720092459`, `20260729060857`, `20260729061523`) while the local files are numbered — so `migration list` reported all three as both local-only *and* remote-only. Same SQL, different labels. Those three rows were re-labelled to `023`/`024`/`025` on 2026-08-04, and 026/027 were recorded with their filename-derived versions from the start.

**⚠️ `supabase db push` does not work from the maintainer's machine.** TCP to `db.<ref>.supabase.co:5432` connects, but the TLS handshake times out over IPv6 (source is an `fd54::` ULA — a NAT64/CLAT or VPN path). Verified this is not an agent-sandbox artifact; it fails identically outside it. So the audit's "standardise on `db push`" recommendation is **not currently achievable**. Working options:

- the IPv4 session pooler (`aws-0-ap-southeast-1.pooler.supabase.com`, reachable — needs the DB password)
- the Dashboard SQL editor
- MCP `apply_migration` — but it stamps timestamp versions, which is what caused the drift

026 and 027 were applied via raw SQL over the Management API, then recorded manually with the version the filename implies — i.e. exactly what `db push` would have written. **If you apply a migration by any route other than `db push`, record it the same way** or the drift comes straight back.

### Auth settings

`supabase/config.toml` is local-scaffold only — do not read production config from it. What I could verify from the live project:

- **Leaked-password protection is DISABLED** (confirmed via security advisor). One toggle in Dashboard → Auth → Password. Free, no code change.
- Providers in use: email OTP + Google OAuth.

I could **not** verify production session config (JWT expiry, refresh-token rotation), email templates, or MFA settings — the Supabase CLI stores its access token in the macOS keychain rather than on disk, so the Management API wasn't reachable from this session. **These remain unaudited.** Check them in the dashboard before you rely on any assumption about session lifetime.

### Storage

One bucket, `inventory-photos`. **Public** (`public = true`), 5 MiB limit, images only.

Two policies on `storage.objects`:
- INSERT: `bucket_id = 'inventory-photos'` — **no folder-ownership check.**
- DELETE: `bucket_id = 'inventory-photos' AND (storage.foldername(name))[1] = auth.uid()::text` — correctly scoped.

**The upload policy is missing the ownership guard that the delete policy has.** Any authenticated user can write into any other user's folder, including overwriting their photos. Delete is protected; upload is not. This is an asymmetry that looks like an oversight rather than a decision.

Migration 024 deliberately dropped the public SELECT policy. That was correct and you should not restore it: the bucket is public, so fetch-by-URL is served by the public object path and bypasses policies anyway — the SELECT policy's only real effect was authorizing *listing*, i.e. letting anyone enumerate every photo ever uploaded. Dropping it closed enumeration without breaking fetches.

### Backups — **unverified, and this is the one I'd chase first**

I could not read the backup/PITR configuration (same keychain limitation as auth config). What I can say:

- The org is on a plan where **Supabase Free tier provides no self-serve backups and no PITR at all.** Pro provides daily backups with 7-day retention; PITR is a paid add-on on top of that.
- This database holds **names, phone numbers, email addresses, home addresses, occupations, and property/financing details for real buyers** — textbook PII under the Philippine Data Privacy Act of 2012 (RA 10173).
- There is no staging database, and preview deployments hold a service-role key against this same instance (§5). The blast radius of one bad migration or one careless script is the entire dataset with no verified recovery path.

**Go confirm the backup situation in the dashboard before you write any migration.** If it turns out to be the Free tier, that is the highest-priority item in this document — higher than anything in §7 — because every other risk here is recoverable and that one is not.

---

## 7. Security Posture

### Already fixed — don't re-litigate these

| Fixed | What it was | Where |
|---|---|---|
| 2026-07-20 | `broker_invites` had an `authenticated token read` policy `USING (true)` — any signed-in user could read **every** agent's invite tokens and `agent_user_id`. Dropped; claim flow validates server-side with the service role. | migration 023, commit `6de4e32` |
| 2026-07-29 | Storage bucket listing let anyone enumerate all uploaded inventory photos. Public SELECT policy dropped. | migration 024 |
| 2026-07-29 | `guard_profile_billing_columns()` had no pinned `search_path`. Now `search_path = ''`. | migration 024 |
| 2026-07-29 | `beta_codes`, `beta_redemptions`, `audit_events` zero-policy state documented as intentional via table comments, so the advisor finding isn't mistaken for an oversight. | migration 025 |

Verified in the live database — all four hold.

### Still open

**1. ~~The 024 RPC revoke was incomplete~~ — FIXED, migration 026 (2026-08-04).** 024 revoked EXECUTE from `anon`/`authenticated` on `handle_auth_user_upsert()` and `rls_auto_enable()`, but both still carried the grant to `PUBLIC` (`=X/postgres`) which those roles inherit through, so the advisor kept firing. 026 revoked from `PUBLIC` as well — and from `guard_profile_billing_columns()`, which 024 had missed entirely. Verified: `has_function_privilege()` now returns false for both roles on all three. Never exploitable (all return trigger/event_trigger, and PostgREST won't expose those as RPC), so this was silencing a true-but-unreachable finding.

**2. Leaked-password protection disabled.** One dashboard toggle. **Still open** — the only security-advisor finding left.

**3. ~~Storage upload policy missing its ownership check~~ — FIXED, migration 026.** The INSERT policy now carries `(storage.foldername(name))[1] = (select auth.uid())::text`, matching the DELETE policy. Note this was purely preventative: there is **no photo-upload code in `src/` at all** (no `.storage` calls, no file inputs) and the bucket holds 0 objects, so nothing could regress.

**4. ~~`inventory_legacy` permissive-insert hole~~ — FIXED, migration 027** (table dropped, §6).

**5. The CSP promises a nonce it never delivers.** *(Comment corrected in Phase 3 to describe what actually ships; the nonce itself is still not implemented.)* `next.config.ts:22` says *"CSP is set dynamically per-request in proxy.ts (middleware) with a nonce."* There is no nonce anywhere in `proxy.ts`. The live CSP is `script-src 'self' 'unsafe-inline' 'unsafe-eval'`, which permits inline script execution — i.e. it provides essentially no XSS protection. The comment describes an intent that was never implemented. Either implement the nonce or fix the comment; right now it actively misleads.

**6. Rate limiting is per-instance and effectively decorative.** `lib/rate-limit.ts` uses a module-level `Map`. On Vercel Fluid Compute each instance has its own, and instances scale out — so the "5 requests / 10 min" limit on sensitive endpoints like beta-code redemption is really 5 *per instance*. *(Phase 4 rewrote the file's own documentation to say this plainly rather than implying protection it can't give; the underlying limitation stands until it's backed by shared state.)* Don't rely on it for brute-force protection.

**7. Preview deployments hold the production service-role key** (§5).

### Things that are working

Origin guard verified returning 403 on foreign origins. Unauthenticated `/api/deals` returns 401. All six security headers live in production. `DEV_USER_ID` correctly hard-gated with a `[SECURITY]` log on misuse. Billing columns on `profiles` protected by a `SECURITY INVOKER` trigger that rejects non-service-role writes. `.gitignore` correctly excludes `.env*`. No secrets in the repo.

---

## 8. Known Issues & Tech Debt — ranked

Ranked by expected damage, not by effort.

| # | Issue | Severity | Suggested owner |
|---|---|---|---|
| 1 | **Backup/PITR posture unverified** on a PII database with no staging environment (§6). Verify first; if Free tier, fix before anything else. | **Critical** | Maintainer, today |
| 2 | **Zero test coverage on all 37 API routes** — the only layer enforcing tenant isolation. 4.66% statement coverage overall. | **Critical** | Backend |
| 3 | **No CI + no branch protection + auto-deploy from `main`.** Nothing can catch a regression before users do. Branch protection needs GitHub Pro; a PR workflow running lint/typecheck/test does not, and would close most of the gap for free. | **High** | DevEx |
| 4 | **Preview deploys share the production service-role key and database** (§5). | **High** | Maintainer |
| 5 | **3 high-severity vulnerabilities** in `sharp` (transitive via `next`). Fix is `next@16.2.12`, a patch bump. **Not applied by this audit** — pushing it to `main` deploys straight to production, and 77 unit tests covering 4.66% of the code cannot validate a framework bump. Ship it deliberately, with a manual smoke test. | **High** | Frontend |
| 6 | **Functions in `iad1`, database in `sin1`** — ~200ms+ of avoidable latency on every request for a Philippines-only product (§5). One setting. | **High** (perf) | DevEx |
| 7 | **Dead monetization surface.** `README` says the product is 100% free with no payments active, but `/checkout`, `/api/billing/*`, `/api/webhooks/lemonsqueezy`, `/api/gcash-unlock`, `/dashboard/admin/gcash`, `components/checkout/`, `components/billing/` are all live routes. They are dormant behind `NEXT_PUBLIC_FREE_BETA_MODE=true` — a flag, not a wall. This is untested, unreviewed, reachable payment-adjacent code. Decide: delete it, or own it. | **High** | Product + Backend |
| 8 | **Migration version drift** — 023/024/025 applied via MCP with timestamp versions while files are numbered (§6). Harmless today because all three are idempotent; confusing forever until reconciled. | Medium | Backend |
| 9 | **Dead migration-fallback branches.** Nine sites across 6 files still carry `if (error.message.includes("does not exist"))` retry-without-columns logic for migration 008 — applied long ago. These branches now catch *any* "does not exist" error and silently degrade, masking real failures. Textbook temporary-turned-permanent. | Medium | Backend |
| 10 | **`resolveUserId()` duplicated in 4 places** despite a comment claiming it lives in exactly one (§1). | Medium | Backend |
| 11 | **Silent failures** on the pipeline page and in deal→contact creation (§2). | Medium | Frontend |
| 12 | **5 ESLint errors:** 3× `react-hooks/set-state-in-effect` (`inventory/page.tsx:38`, `PipelineBoard.tsx:135`, `DashboardDataProvider.tsx:49`) causing cascading renders, and 2× `react-hooks/refs` in `Sheet.tsx:36,43` (ref mutation during render). Left unfixed by this audit — the `Sheet.tsx` fix changes focus-trap timing and needs manual UI verification. | Medium | Frontend |
| 13 | ~~**`inventory_legacy` is a zombie**~~ — **RESOLVED 2026-08-04.** Both rows archived outside the repo, table dropped by migration 027. Took its 6 policies, 8 unused indexes and the permissive-insert hole with it. | ~~Medium~~ done | — |
| 14 | **CSP comment describes a nonce that doesn't exist** (§7). | Medium | Frontend |
| 15 | **`types/` is hand-maintained**, not generated from the schema. Guaranteed to drift. `supabase gen types typescript` exists. | Medium | Backend |
| 16 | **`ADMIN_EMAILS` missing from Preview** — admin surface untestable pre-production (§5). | Low | DevEx |
| 17 | **Dead local code:** `checkPhoneDup` (`AddDealModal.tsx:167`), `contentRef` (`DealDetailView.tsx:47`), `agentGross` (`CommissionCalc.tsx:109` — unused variable in commission math, worth a look before deleting), unused `LIMITS` import (`team/invite/[token]/join/route.ts:5`). | Low | Frontend |
| 18 | **Two fully-merged stale branches** (`release`, `revamp/phase-6a`, both 0 ahead) and an abandoned worktree at `.claude/worktrees/inventory-contacts-phase2/`. **Not deleted by this audit** — confirm before removing. | Low | Maintainer |
| 19 | **20 RLS policies use unwrapped `auth.uid()`**, re-evaluated per row. Wrap as `(select auth.uid())`. Irrelevant at 25 rows; a real problem at 100k. | Low | Backend |
| 20 | **26 unused indexes, 1 duplicate index** (`broker_links_broker_idx` / `idx_broker_agent_links_broker`), 2 unindexed FKs. Mostly on `inventory_legacy` — resolves itself with #13. | Low | Backend |
| 21 | **No `typecheck` script**; stale `.next/dev/types` makes `tsc` fail on fresh checkouts (§3). | Low | DevEx |
| 22 | **No CODEOWNERS.** Moot at one collaborator; add it when the second person joins. | Low | Maintainer |

### Applied by this audit (low-risk, reversible)

Verified green afterwards: **typecheck clean, 77/77 tests pass, lint down from 29 findings to 24.**

- **Created `.env.example`** — all 11 environment variables documented with warnings on the two dangerous ones (`SUPABASE_SERVICE_ROLE_KEY`, `DEV_USER_ID`). There was no such file; `ADMIN_EMAILS` wasn't even in `.env.local`.
- **`.gitignore`** — added `!.env.example` so the new file isn't swallowed by the `.env*` rule.
- **`eslint.config.mjs`** — ignore `coverage/**` and `.claude/**`. Lint was scanning build artifacts and an abandoned worktree, which drowned real findings in noise.
- **Removed dead `isTeamPlan()`** from `lib/subscription.ts` — marked `@deprecated`, zero callers.
- **Removed a stale `eslint-disable`** in `lib/__tests__/contrast.test.ts` that suppressed a rule reporting nothing.

Nothing riskier was touched. No GitHub access, branch, protection rule, Vercel setting, or Supabase production setting was modified.

---

## 9. Health scorecard

| Category | Tool | Score | Status | Detail |
|---|---|---|---|---|
| Type check | `tsc --noEmit` | 10/10 | CLEAN | 0 source errors (after `rm -rf .next`) |
| Lint | `eslint .` | 3/10 | CRITICAL | 5 errors, 19 warnings |
| Tests | `vitest run` | 10/10 | CLEAN | 77/77 passing, 11 files |
| Dead code | knip | — | SKIPPED | not installed |
| Shell lint | shellcheck | — | SKIPPED | no shell scripts in repo |

**Composite: 8.2 / 10** — and that number is misleading. The test category scores 10/10 because every test passes, but 77 tests cover 4.66% of statements and 0 of 37 API routes. **Read the composite as "the code that is checked, checks out." Most of the code is not checked.**

First health run — no trend data yet.

---

## 10. Your first week

**Safe first PRs** (contained, verifiable, real value):
1. Consolidate the four `resolveUserId()` implementations into the one helper (#10).
2. Delete the nine dead migration-008 fallback branches (#9).
3. Add a GitHub Actions workflow running `lint` + `tsc --noEmit` + `test` on every PR (#3).
4. Fix the pipeline page's silent-failure path by copying `DashboardDataProvider`'s `errorBell` pattern (#11).

**Don't touch without a conversation:** anything in `src/app/api/**` ownership filters, RLS policies, `NEXT_PUBLIC_FREE_BETA_MODE`, the centavo/peso boundary, or a migration — until backups are confirmed (#1).

**Answered by the maintainer, 2026-07-29** — these were the audit's three open questions:

1. **Dormant billing surface (#7):** **delete it entirely.** Note this supersedes `CLAUDE.md`, which describes the billing backend as deliberately orphaned-not-deleted; update that file as part of the removal.
2. **`inventory_legacy` (#13):** **export both rows to an archive, then drop the table.** (It has 2 rows, not 1 — see the correction in §6.)
3. **Supabase plan tier (#1):** **Free.** No daily backups, no PITR. A one-off logical backup was taken 2026-07-29 14:20 UTC to `~/BrokerFlow-backups/` (outside the repo, `chmod 700`, contains real PII — never commit it); see `RESTORE.md` there for scope and its limitations. **This is a snapshot, not ongoing protection — the tier is still Free.** Re-take it immediately before any destructive migration.
