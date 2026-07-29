# BrokerFlow remediation — agent prompt

Copy everything below the line into a fresh session. It is self-contained.

---

You are working on **BrokerFlow**, a lead-and-pipeline CRM for independent Philippine real estate agents. Closed free beta, ~10 real users, real client PII in production.

**Repo:** `/Users/jameshiguit/BrokerFlow/brokerflow` — note the app is in a **nested subdirectory**; `BrokerFlow/` contains an unrelated second `package.json`. Work only in `brokerflow/`.
**GitHub:** `JHig52/BrokerFlow` (private) · **Vercel:** project `brokerflow`, org `yukonbru0awler8h0s-projects` · **Supabase:** ref `bzrwdvwjaymjydvwkenm` (region `ap-southeast-1`)

Read `HANDOFF.md` at the repo root first. It is a full audit from 2026-07-29 and every item below traces back to it.

## Commands

```
npx tsc --noEmit     # clean only after `rm -rf .next` — stale generated types otherwise
npm run lint         # currently 5 errors, 19 warnings
npx vitest run       # currently 77/77 passing
```

## The one thing you must understand before editing anything

**Row-level security is not what protects user data in this app.** All 15 tables have RLS enabled with correct owner-scoped policies — but every one of the 37 routes in `src/app/api/**` uses `createAdminClient()`, the Supabase **service-role** client, which bypasses RLS entirely. Tenant isolation is enforced by hand-written `.eq("user_id", userId)` filters in each route. Twelve routes carry exactly one.

Deleting or weakening one of those filters is a full cross-tenant data breach that no policy will catch. There are currently **zero tests on any of these routes**.

## Do not touch these — they look wrong and are correct

1. **`audit_events`, `beta_codes`, `beta_redemptions` have RLS enabled with zero policies.** The security advisor flags this as `rls_enabled_no_policy`. It is deliberate and documented in live table comments (migration 025). Zero policies means only the service role can touch the table — correct for an audit log. Adding a policy weakens it.
2. **The `handle_auth_user_upsert` / `rls_auto_enable` advisor warnings are not exploitable.** Both `RETURN trigger` / `RETURN event_trigger`; PostgREST refuses to expose trigger-returning functions as RPC, and they cannot be called from SQL outside a trigger. Phase 4 cleans up the grant anyway, but do not treat this as an active vulnerability or rewrite the functions.
3. **Prices are stored as integer centavos and divided by 100 for display.** See `src/app/dashboard/pipeline/page.tsx`. Respect that boundary or you introduce 100× money bugs.
4. **`NEXT_PUBLIC_FREE_BETA_MODE=true`** unlocks every user and is computed per request, never persisted. Do not "clean it up."
5. **There are no server actions and that is intentional.** All mutations go through `fetch()` → `/api/*`. Do not introduce `"use server"` — it would create a second auth path.

## Rules of engagement

- **Work phase by phase, in order.** Later phases depend on the safety net earlier ones build.
- **Run `npm run lint && npx tsc --noEmit && npx vitest run` after every phase.** Do not start the next phase with any of them regressed.
- **One PR per phase**, using Conventional Commits with a scope (`fix(security):`, `feat(ci):`, `refactor(auth):`) to match existing history.
- **`main` auto-deploys to production on push.** Never commit directly to `main`. Branch, PR, merge deliberately.
- **STOP and ask the human before:** applying any database migration, changing any Vercel or Supabase production setting, deleting any branch, changing GitHub access or protection rules, or bumping `next`. These are marked 🛑 below.

---

# Phase 0 — Backup verification 🛑 BLOCKING

**Nothing else proceeds until this is answered.** This database holds buyer names, phone numbers, home addresses, occupations, and financing details — PII under the Philippine Data Privacy Act (RA 10173). There is no staging database. Recovery posture is currently unverified.

Ask the human to check the Supabase dashboard and report back:
- What plan tier is the org on?
- Are daily backups enabled? What retention?
- Is PITR enabled?

**If the answer is Free tier / no backups:** stop all other work and fix that first. Every other item in this plan is recoverable; this one is not.

Also ask the human, since it changes scope downstream:
- **What is the plan for the dormant billing code?** `/checkout`, `/api/billing/*`, `/api/webhooks/lemonsqueezy`, `/api/gcash-unlock`, `/dashboard/admin/gcash`, `src/components/checkout/`, `src/components/billing/` are all live routes, dormant only behind a feature flag. The README says the product is 100% free with no payments active. Delete it, or own and test it? (Phase 6 acts on the answer.)
- **Is the single row in `inventory_legacy` needed?** Nothing in the codebase references the table since migration 022.

---

# Phase 1 — Safety net (zero production risk)

Build the thing that catches regressions in every later phase.

1. **Add `.github/workflows/ci.yml`** running on every PR and on push to `main`: `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npx vitest run`. No secrets needed — none of these touch the network. Note branch protection cannot be enabled (private repo on GitHub Free returns 403 on the protection API), so this workflow is advisory; make it visible rather than silent.
2. **Add `"typecheck": "tsc --noEmit"` to `package.json` scripts.**
3. **Fix the fresh-checkout typecheck failure.** `npx tsc --noEmit` fails on a clean clone with 6 phantom errors in `.next/dev/types/*` — stale generated artifacts, not real errors. Either scope the `tsconfig.json` `include` more tightly or have the typecheck script clear them first. Verify by deleting `.next`, running `npm run build`, then `npm run typecheck`.
4. **Add a CI note to `README.md`** so the next person knows what gates exist.

**Verify:** open a throwaway PR and confirm the workflow runs and passes.

---

# Phase 2 — Tests on the isolation layer

This is the highest-value engineering work in the plan. Current coverage is **4.66% of statements, 0 of 37 API routes**.

Do not chase a coverage number. Test the thing that would cause a breach.

1. **Write ownership-isolation tests for the highest-traffic routes first:** `api/deals/route.ts`, `api/deals/[id]/route.ts`, `api/contacts/route.ts`, `api/contacts/[id]/route.ts`, `api/deals/[id]/documents/route.ts`, `api/deals/[id]/activity/route.ts`.

   For each, the test that matters is: **user A cannot read, update, or delete user B's row.** Mock the Supabase admin client and assert the query carries the correct ownership filter, or run against a seeded local Supabase — your call, but state which and be consistent.

2. **Add a test for `resolveUserId()`** covering: no session → `null`; `DEV_USER_ID` set with `NODE_ENV=development` → returns it; `DEV_USER_ID` set with `NODE_ENV=production` → **ignored**, and the `[SECURITY]` error logged. This guards the bypass that Phase 3 consolidates.

3. **Add a test for the centavo↔peso boundary** in the pipeline row mapper.

Existing tests live in `__tests__/` directories beside their subject (`src/lib/__tests__/`, `src/components/deals/__tests__/`). Follow that. `vitest.config.ts` runs in a `node` environment and only picks up `src/**/*.test.ts(x)`.

**Verify:** every new test fails when you deliberately remove the ownership filter it guards. A test that passes with the filter deleted is worthless — check this explicitly for at least two of them.

---

# Phase 3 — Code correctness (now protected by Phases 1–2)

1. **Consolidate `resolveUserId()`.** `src/lib/auth.ts` is the canonical helper and its own comment claims the `DEV_USER_ID` bypass "lives ONLY here so it can't drift per-route." It has already drifted into three more places: `src/app/dashboard/pipeline/page.tsx` (lines ~6-14), `src/app/dashboard/layout.tsx` (line ~10), and `src/proxy.ts`. Make all callers use the helper. Not currently exploitable — all four correctly gate on `NODE_ENV === "development"` — but it is four places to get right instead of one.

2. **Delete the dead migration-008 fallback branches.** Nine sites across six files still carry `if (error.message.includes("does not exist"))` retry-without-columns logic for a migration applied long ago. They now catch *any* "does not exist" error and silently degrade, masking real failures:
   - `src/app/api/deals/route.ts` (3 sites)
   - `src/app/api/deals/[id]/route.ts`
   - `src/app/api/deals/[id]/archive/route.ts`
   - `src/app/api/followups/route.ts`
   - `src/app/api/broker/agents/route.ts`
   - `src/app/broker/[token]/page.tsx`
   - `src/app/dashboard/settings/billing/page.tsx`

   Confirm each column exists in the live schema before removing its fallback.

3. **Fix the two silent-failure paths:**
   - `src/app/dashboard/pipeline/page.tsx:38` — `if (error || !data) return []` renders a database error as "you have no deals." Commit `6de4e32` fixed this class of bug for inventory and follow-ups but missed the pipeline. Copy the pattern from `src/components/providers/DashboardDataProvider.tsx`, which tracks an `errorBell` state and distinguishes "failed" from "empty."
   - `src/app/api/deals/route.ts` POST — if contact creation fails, `newContact` is undefined and the deal is silently created with a null `contact_id`, orphaned from the CRM layer. Surface the failure.

4. **Fix the 5 ESLint errors:**
   - `react-hooks/set-state-in-effect` (cascading renders): `src/app/dashboard/inventory/page.tsx:38`, `src/components/pipeline/PipelineBoard.tsx:135`, `src/components/providers/DashboardDataProvider.tsx:49`
   - `react-hooks/refs` (ref mutation during render): `src/components/ui/Sheet.tsx:36` and `:43`

   **`Sheet.tsx` needs manual UI verification** — line 43 keeps `onClose` in a ref specifically so the Esc handler doesn't yank focus mid-keystroke (the comment explains the FollowUpDrawer case). The naive fix changes focus-trap timing. Run the app, open a sheet, type in a textarea, press Esc, and confirm behavior is unchanged before shipping.

5. **Remove dead locals** flagged by lint: `checkPhoneDup` (`AddDealModal.tsx:167`), `contentRef` (`DealDetailView.tsx:47`), unused `LIMITS` import (`api/team/invite/[token]/join/route.ts:5`). **Investigate `agentGross` (`CommissionCalc.tsx:109`) before deleting** — an unused variable inside commission math may mean a calculation step was dropped rather than that the variable is surplus.

6. **Fix the misleading CSP comment.** `next.config.ts:22` says *"CSP is set dynamically per-request in proxy.ts (middleware) with a nonce."* There is no nonce anywhere. The live policy is `script-src 'self' 'unsafe-inline' 'unsafe-eval'`, which offers essentially no XSS protection. Either implement the nonce properly or correct the comment to describe reality. Do not leave it as-is.

**Verify:** lint down to 0 errors. Tests still 100% green. Run the app and exercise the pipeline board (drag a deal between stages, confirm the optimistic update and rollback both still work).

---

# Phase 4 — Security fixes 🛑 (migration requires approval)

Batch the database changes into **one migration**, `026_security_fixes.sql`. Write it, show it to the human, and **do not apply it without explicit approval.**

Migration contents:

1. **Complete the incomplete revoke from migration 024.** 024 ran `revoke execute ... from anon, authenticated` on `handle_auth_user_upsert()` and `rls_auto_enable()`, but both still carry a grant to `PUBLIC` (`=X/postgres` in the ACL), which `anon`/`authenticated` inherit — so the advisor still fires. Add `REVOKE EXECUTE ON FUNCTION ... FROM PUBLIC` for both. No behavior change: triggers invoke their functions regardless of EXECUTE grants.

2. **Fix the storage upload policy.** The `inventory-photos` bucket has an INSERT policy checking only `bucket_id = 'inventory-photos'` — **no folder-ownership check** — so any authenticated user can write into any other user's folder. The DELETE policy already does this correctly. Add the matching guard:
   ```sql
   (storage.foldername(name))[1] = (auth.uid())::text
   ```
   Do **not** restore the public SELECT policy that 024 dropped — dropping it was correct, it only ever authorized *listing* (letting anyone enumerate every uploaded photo) since the bucket is public and fetch-by-URL bypasses policies.

3. **Resolve `inventory_legacy`** — pending the Phase 0 answer. It has 1 row, 6 overlapping RLS policies, 8 unused indexes, zero code references since migration 022, and a genuine hole: its `Authenticated insert inventory` policy is `WITH CHECK (auth.uid() IS NOT NULL)`, so any signed-in user can insert a row attributed to anyone. Because Postgres policies are permissive (OR'd), this defeats the stricter `owner full access` policy beside it. If the human confirms the row is disposable, drop the table. If not, at minimum tighten that policy.

Apply via **`supabase db push`**, not the MCP `apply_migration` tool — see Phase 6 item 1 for why.

Outside the migration:

4. **Ask the human to enable leaked-password protection** in Supabase Dashboard → Auth → Password. One toggle, confirmed disabled by the security advisor.

5. **Ask the human to verify production auth settings** the audit could not read (the CLI token is in the macOS keychain, so the Management API was unreachable): session/JWT expiry, refresh-token rotation, email templates, MFA. Note that `supabase/config.toml` is an untouched local scaffold and does **not** reflect production.

6. **Document the rate limiter's real behavior.** `src/lib/rate-limit.ts` uses a module-level `Map`, so on Vercel Fluid Compute the "5 requests / 10 min" limit on sensitive endpoints is really 5 *per instance*, and instances scale out. Its own comment already says "Swap for Upstash Redis on multi-instance" — which is the deployed situation. Either swap it or make the comment state plainly that it is not brute-force protection. Do not leave callers believing it is.

**Verify after applying:** re-run `get_advisors(type: "security")` and confirm only the three intentional `rls_enabled_no_policy` INFO findings remain. Upload a photo through the app and confirm it still works.

---

# Phase 5 — Infrastructure 🛑 (all items require approval)

None of these are code changes. Prepare each, explain the tradeoff, and let the human execute or approve.

1. **Move Vercel functions to `sin1`.** Functions currently execute in `iad1` (Washington DC) while the database is in `ap-southeast-1` (Singapore) — confirmed via `x-vercel-id: sin1::iad1::`. A Manila user's request crosses the Pacific twice per query, ~200ms+ of avoidable latency on every API call for a Philippines-only product. Single setting change, large measurable payoff. Measure before and after.

2. **Separate preview from production.** `SUPABASE_SERVICE_ROLE_KEY` is defined for both Preview and Production against the same Supabase project, so any preview build from any branch holds an RLS-bypassing key against live PII — and preview URLs are reachable by anyone with the link. Options, in order of preference: a separate Supabase project for preview; or Supabase branching; or at minimum Vercel deployment protection on preview URLs. Present the options, don't pick unilaterally.

3. **Add `ADMIN_EMAILS` to the Preview environment.** It is Production-only, so `/dashboard/admin/gcash` and `/api/admin/gcash-verify` fail closed on preview — safe, but it means admin changes cannot be tested before they reach production.

4. **Populate the Vercel `development` environment.** It has **zero** variables, so `vercel env pull` gives a new hire nothing and onboarding requires manually obtaining every credential. This is the single biggest setup blocker.

5. **Bump `next` to 16.2.12** to clear 3 high-severity `sharp` vulnerabilities (`npm audit`). Patch-level within 16.2.x. **Do this deliberately, on its own PR, with a manual smoke test** — CI from Phase 1 plus tests from Phase 2 will help, but they still cannot fully validate a framework bump, and merging to `main` deploys straight to production. Smoke test at minimum: login, pipeline board drag, deal detail, contact creation, photo upload.

---

# Phase 6 — Cleanup

1. **Reconcile migration history.** Migrations 023–025 were applied through the Supabase MCP `apply_migration` tool, which stamps timestamp versions (`20260720092459`, `20260729060857`, `20260729061523`), while the local files are numbered `023_`–`025_`. So `supabase migration list --linked` reports all three as local-only *and* shows three phantom remote-only entries. They are the same migrations — the SQL never diverged, only the version labels. All three are idempotent (`drop policy if exists`, `revoke`, `alter function`, `comment on`), so re-application is harmless today, but the next non-idempotent migration applied this way will not be. Reconcile the history table, then **standardize on `supabase db push` for everything going forward** and note that decision in `HANDOFF.md`.

2. **Generate types from the schema.** `src/types/` is hand-maintained and guaranteed to drift from the database. Wire up `supabase gen types typescript` and reconcile against the hand-written types — treat any mismatch you find as a bug report, not just a diff to accept.

3. **Act on the billing decision** from Phase 0. If deleting: remove `/checkout`, `/api/billing/*`, `/api/webhooks/lemonsqueezy`, `/api/gcash-unlock`, `/dashboard/admin/gcash`, `src/components/checkout/`, `src/components/billing/`, the `subscriptions` table, and the `LEMONSQUEEZY_*` env vars. If keeping: it needs tests, because it is payment-adjacent code with none.

4. 🛑 **Delete the two stale branches** — `release` and `revamp/phase-6a`, both **0 commits ahead** of `main` (fully merged, nothing to lose), last touched 2026-07-17. Confirm with the human first.

5. **Delete the abandoned worktree** at `.claude/worktrees/inventory-contacts-phase2/`. Unregistered with git (`git worktree list` shows only the main checkout). Safe to remove.

6. **Add `CODEOWNERS`** — moot at one collaborator, worth having before a second person joins.

7. **Database hygiene** (low urgency, mostly resolves itself if `inventory_legacy` is dropped): wrap 20 RLS policies' bare `auth.uid()` as `(select auth.uid())` to stop per-row re-evaluation; drop the duplicate index (`broker_links_broker_idx` / `idx_broker_agent_links_broker`); review 26 unused indexes and 2 unindexed foreign keys. Irrelevant at 25 rows, real at 100k.

---

# Definition of done

- `npm run lint` → 0 errors
- `npx tsc --noEmit` → clean from a fresh checkout, no `rm -rf .next` needed
- `npx vitest run` → green, with meaningful coverage on API-route ownership filters
- CI runs on every PR and passes on `main`
- `get_advisors(type: "security")` → only the three intentional `rls_enabled_no_policy` INFO findings
- `npm audit` → no high-severity vulnerabilities
- `supabase migration list --linked` → local and remote agree
- Backup posture confirmed and adequate for production PII
- `HANDOFF.md` updated to reflect the new reality — it is the onboarding doc, so a stale one is worse than none

Report status per phase as **DONE** (with evidence), **DONE_WITH_CONCERNS** (list them), or **BLOCKED** (state the blocker and what you tried). Do not mark a phase done on the basis of code written but unverified.
