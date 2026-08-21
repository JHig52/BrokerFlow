# Phase 5 — Infrastructure

Prepared 2026-08-21. **Decisions made the same day** — recorded under each item.

Phase 5's own rule: *"None of these are code changes. Prepare each, explain the
tradeoff, and let the human execute or approve."* Item 5 is the exception — it is a
code change, and the plan asks for it on its own PR with a manual smoke test.

Three of the five items had moved since the plan was written on 2026-07-29. Those
corrections are called out inline.

---

## Decisions (James, 2026-08-21)

**Standing context: BrokerFlow is a proof of concept / MVP.** James accepted the
Supabase Free tier and its consequences deliberately, rather than by omission. That
resolves item 2 and keeps the Phase 0 backup posture as-is. Do not re-open either
without new information.

| # | Item | Decision | State |
|---|------|----------|-------|
| 5 | Bump `next` to 16.3.1 | **Do it** | Branch pushed, PR open, awaiting the manual smoke test below |
| 1 | Functions → `sin1` | **Do it**, via committed `vercel.json` | On this branch; takes effect on merge to `main` |
| 4 | Populate `development` env | **Partial** — non-secret variables only | Applied |
| 2 | Separate preview from production | **Accept as-is, change nothing** | Closed |
| 3 | `ADMIN_EMAILS` → Preview | **Skip** | Closed |

---

## Item 1 — Move Vercel functions to `sin1`

### Confirmed, live

Project `prj_AsHPumYd7wKSVCS6TBlEuKl92mIu`, read from the Vercel API on 2026-08-21:

```
serverlessFunctionRegion: "iad1"
resourceConfig:           {"fluid": true, "functionDefaultRegions": ["iad1"]}
functionDefaultTimeout:   300
nodeVersion:              "24.x"
```

And on the wire, against `https://brokerflow-two.vercel.app`:

```
x-vercel-id: sin1::iad1::82v4s-1787285469875-289f3488ad47
```

The request terminates at the Singapore PoP and is then carried to Washington DC to
run. The audit's finding is exactly right.

### Measured cost, from Manila (this machine, 2026-08-21)

Medians of repeated `curl` TTFB samples:

| What | Path | Median | Range |
|---|---|---|---|
| CDN hit — never leaves Asia | `/` (`x-vercel-cache: HIT`) | **163 ms** | 155–467, n=8 |
| Function, zero DB queries | `/api/deals` → 401 | **410 ms** | 388–659, n=12 |
| Function + exactly one DB query | `/api/broker/<bogus-uuid>` → 404 | **717 ms** | 652–1290, n=14 |
| Manila → Supabase directly | `bzrwdvwjaymjydvwkenm.supabase.co/rest/v1/` | **47 ms** | TCP connect 12 ms, n=5 |

Reading those differences:

- **~250 ms** is the pure `sin1 → iad1 → sin1` detour (410 − 163), paid on *every*
  function request even when it touches nothing.
- **~307 ms** is what each Supabase round trip costs *from iad1* (717 − 410). A
  function in `sin1` would pay roughly what this machine pays — single-digit to
  low-double-digit ms, since `sin1` and the database are both `ap-southeast-1`.
- A page that issues 2–3 queries is therefore paying **~0.9–1.2 s** of pure geography.

Expected after the move: the `/api/broker/...` shape should land near **~200 ms**,
down from ~717 ms.

### Feasibility — this *is* available on Hobby

Worth stating explicitly, because it is the obvious thing to worry about. The Vercel
team `team_rzouJ9Ym6CE7OMRMLstp0IAR` is on `billing.plan: "hobby"`. Per
[the region docs](https://vercel.com/docs/functions/configuring-functions/region#limits),
the plan limit is on the *number* of regions, not on *which* one:

| Plan | Function regions |
|---|---|
| Hobby | Single region |
| Pro | 5 regions |
| Enterprise | All regions |

So Hobby can run in one region of its choosing. `sin1` is a full compute region
(`ap-southeast-1`, Singapore) — the same AWS region the Supabase project sits in.
**No plan upgrade is needed for this item.**

### Two ways to do it

**(a) Dashboard** — Settings → Functions → Function Regions → Singapore (`sin1`).
Takes effect on the next deployment.

**(b) `vercel.json`, version-controlled** — the repo has no `vercel.json` today:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "regions": ["sin1"]
}
```

**Chose (b)** — committed as `vercel.json` on this branch. The recurring theme of the
whole audit is settings that live only in a dashboard and drift silently. This one is
reviewable, survives project recreation, and applies to preview builds too.

`vercel.json` overrides the project's `serverlessFunctionRegion: "iad1"` setting, so
the dashboard value can be left alone. **The change takes effect on the next
deployment** — meaning preview builds from this branch already run in `sin1`, and
production switches when this branch merges to `main`.

### Tradeoffs

- **Non-PH users get slower.** BrokerFlow is a Philippines-only product. Non-issue.
- **`sin1` on-demand rates run ~30% above `iad1`** (e.g. fast data transfer $0.16 vs
  $0.15/GB; edge requests $2.60 vs $2.00 per million). Those rate cards are
  Pro-plan-only — on Hobby there is no on-demand billing, just included allowances.
  At ~10 beta users this is not a consideration.
- **No failover** — but that is true today as well; multi-region failover is
  Enterprise-only.
- **Cold starts unchanged.** Fluid Compute is already enabled.

### Re-measure after (same script as the "before" numbers)

```bash
URL=https://brokerflow-two.vercel.app
med(){ sort -n | awk '{a[NR]=$1} END{printf "n=%d min=%.0fms med=%.0fms max=%.0fms\n",NR,a[1]*1000,a[int((NR+1)/2)]*1000,a[NR]*1000}'; }
for i in $(seq 12); do curl -s -o /dev/null -w "%{time_starttransfer}\n" "$URL/api/deals"; done | med
for i in $(seq 12); do curl -s -o /dev/null -w "%{time_starttransfer}\n" "$URL/api/broker/00000000-0000-0000-0000-000000000000"; done | med
curl -s -D - -o /dev/null "$URL/api/deals" | grep -i x-vercel-id
```

The `x-vercel-id` should read `sin1::` with no second region.

---

## Item 2 — Separate preview from production

### Correction: the audit's premise has partly expired

The plan says *"preview URLs are reachable by anyone with the link."* **That is no
longer true.** Checked 2026-08-21:

```
ssoProtection:     {"deploymentType": "all_except_custom_domains"}
gitForkProtection: true
```

And on the wire — both preview aliases redirect to Vercel SSO:

```
brokerflow-git-fix-phase4-security-…vercel.app  → 302 https://vercel.com/sso-api?…
brokerflow-git-main-…vercel.app                 → 302 https://vercel.com/sso-api?…
```

Production (`brokerflow-two.vercel.app`) stays public, as intended. So the audit's
*third-choice* mitigation — Vercel deployment protection on preview URLs — is
**already in place**, and fork builds require authorization on top of that.

### What is still true

`SUPABASE_SERVICE_ROLE_KEY` is defined for **both** Preview and Production against
the same Supabase project (`vercel env ls`, created 63 days ago). Deployment
protection stops a stranger from *reaching* a preview URL. It does not stop *code on
a branch* from using the key — at build time or at runtime — against live PII.

So the threat model narrows from "anyone with a link" to "a branch with careless or
malicious code". Real, but a different order of severity than the audit implied.

### Options, and their status today

| Option | Status |
|---|---|
| (a) Separate Supabase project for preview | ❌ **Blocked** |
| (b) Supabase branching | ❌ **Blocked** — Pro-only |
| (c) Vercel deployment protection on previews | ✅ **Already done** |
| (d) Strip Supabase credentials from Preview | ✅ Available, real cost |

**Why (a) is blocked.** Org `rjhsfmporbsqmtmplljx` is still `plan: "free"`, and it now
holds **two** active projects:

- `bzrwdvwjaymjydvwkenm` — BrokerFlow production, `ap-southeast-1`
- `eysgeaacmbuejmvlrrta` — `apac-works-poc`, created 2026-08-19

Supabase Free caps active projects at 2. There is no third slot for a preview
project without upgrading, or pausing/deleting `apac-works-poc`.

**Option (d), in detail.** Remove `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` from Preview.
`src/proxy.ts:47-53` already degrades gracefully when Supabase is unconfigured — it
skips auth enforcement and still applies security headers. But every route under
`src/app/api/**` uses `createAdminClient()` and would fail. Preview becomes a
UI-only surface: you can review layout and styling on a branch, but you cannot
functionally test it before merging to `main`, which auto-deploys to production.

### The decision worth putting in front of yourself

**Supabase Pro ($25/mo) resolves this item and the still-open Phase 0 blocker with
one decision.** Pro brings branching (option b) *and* daily backups plus PITR — and
Phase 0 is still unresolved: the org is on Free, so a production database holding
real PII for ~10 beta users has no ongoing backup at all.

Related and worth knowing before deciding: **the manual snapshot is stale.** The
verified logical backup at `~/BrokerFlow-backups/2026-07-29T14-20-38Z/` predates the
Phase 4 migrations applied on 2026-08-04, which dropped `inventory_legacy`. There
has been no snapshot since.

If Pro is not on the table, the defensible position is: **accept the residual risk
and change nothing here.** Protection plus fork protection already close the
outsider path, and option (d) trades a modest security gain for the loss of
pre-merge functional testing on a repo whose `main` deploys straight to production.

### Decision — accept as-is, change nothing (2026-08-21)

James declined the Pro upgrade, on the grounds that BrokerFlow is a proof of concept
he demos rather than a business running on live customer data. Nothing was changed
for this item.

What that accepts, stated plainly so it is not rediscovered as a surprise:

- Preview builds keep an RLS-bypassing key against the production database. Anyone
  who can push a branch can run code with it. Today that is one person.
- The production database still has **no daily backups and no PITR** (Phase 0). The
  only snapshot is `~/BrokerFlow-backups/2026-07-29T14-20-38Z/`, which predates the
  2026-08-04 Phase 4 migrations and is therefore not a clean restore point.

If BrokerFlow stops being a POC — a paying user, a second collaborator, or client
data someone would miss — both of these become real, and Supabase Pro closes both.
**Re-take a manual snapshot before any further destructive migration** regardless.

---

## Item 3 — Add `ADMIN_EMAILS` to the Preview environment

### Confirmed

`vercel env ls` shows `ADMIN_EMAILS` in **Production only**, created 60 days ago.
Two consumers, both fail closed when it is unset:

- `src/app/dashboard/admin/gcash/page.tsx:12` — `redirect("/dashboard")`
- `src/app/api/admin/gcash-verify/route.ts:8` — early return when the list is empty

So preview is safe today, just untestable. The audit's read is correct.

### Decision — skipped (2026-08-21)

Both consumers are on the deletion list. Phase 0 decision #2 was to **delete the
dormant billing surface entirely**, explicitly naming `/dashboard/admin/gcash` and
`/api/gcash-unlock`; Phase 6 item 3 executes that. Adding an environment variable to
configure code that is scheduled for removal is churn.

If the billing-deletion decision is reversed, the command is one line — it prompts
for the value interactively, so the secret is typed directly into the CLI:

```bash
vercel env add ADMIN_EMAILS preview
```

---

## Item 4 — Populate the Vercel `development` environment

### Confirmed

`vercel env ls` returns **zero** variables scoped to `development`. `vercel env pull`
gives a new developer an empty file. The audit is right that this blocks onboarding.

### The hazard the plan does not name

Of the nine variables the app reads, the three that actually block a working local
setup are the Supabase ones. Putting the **production** `SUPABASE_SERVICE_ROLE_KEY`
into `development` means `vercel env pull` writes an RLS-bypassing key to the live
PII database, in plaintext, onto every present and future collaborator's laptop —
with no branch, no review, and no deployment protection in the way.

That is a *larger* exposure than item 2, not a smaller one, and it would be created
in the name of developer experience.

### Recommended split

**Do now** — populate `development` with the values that are not production secrets.
Each command prompts for the value interactively:

```bash
vercel env add NEXT_PUBLIC_APP_URL development                    # http://localhost:3000
vercel env add NEXT_PUBLIC_FREE_BETA_MODE development             # true
vercel env add NEXT_PUBLIC_SUPPORT_WHATSAPP development
vercel env add NEXT_PUBLIC_LEMONSQUEEZY_CHECKOUT_URL development
```

That covers four of nine and costs nothing. The last two are empty in the current
`.env.local` anyway.

**Do not** add `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, or
`NEXT_PUBLIC_SUPABASE_ANON_KEY`. The correct fix for those is a separate development
Supabase project — the same Free-tier project-cap blocker as item 2(a).

### One softening of the audit's framing

`.env.example` already documents **every** variable the app reads, with an explicit
warning on the service-role key and a note on the `DEV_USER_ID` bypass. It is good.
So the onboarding blocker is not missing documentation — it is credential
provisioning, and `vercel env pull` can only "solve" that by doing the unsafe thing.
Pointing a new developer at `.env.example` and handing them credentials out of band
is the safer path until a dev project exists.

---

## Item 5 — Bump `next`

### Correction: the plan's target no longer works

The plan says *"Bump `next` to 16.2.12 to clear 3 high-severity `sharp`
vulnerabilities. Patch-level within 16.2.x."* As of 2026-08-21, on `main` at
`21960be`:

- `npm audit` reports **6** high-severity findings, not 3.
- The advisory range for the Next.js findings is **`9.3.4-canary.0 – 16.3.0-preview.10`**.
  Every 16.2.x release, 16.2.12 included, falls inside it. **No 16.2.x version clears
  these.**
- `npm` names **16.3.1** as the fix. That is a **minor** bump, not the patch-level
  bump the plan assumed — which raises the bar on the smoke test.

Nine Next.js advisories are in scope. Which actually bite here:

| Advisory | Applies? |
|---|---|
| Middleware / Proxy bypass, App Router + Turbopack + single locale ([GHSA-6gpp-xcg3-4w24](https://github.com/advisories/GHSA-6gpp-xcg3-4w24)) | **Yes** — see below |
| DoS in App Router using Server Actions | No — no server actions (plan rule #5) |
| SSRF in Server Actions on custom servers | No — no server actions, no custom server |
| Unauthenticated disclosure of internal Server Function endpoints | No — no server actions |
| Unbounded Server Action payload in Edge runtime | No — no server actions |
| Two cache-confusion issues on requests with bodies | Possibly — POST/PATCH routes |
| SSRF in rewrites via attacker-controlled destination | No — no rewrites configured |
| DoS in Image Optimization API using SVGs | Possibly — `next/image` is configured |
| `sharp` libvips CVEs, `postcss`, `nanoid` (transitive) | Yes, cleared by the bump |

**On the middleware bypass**, the one that looks alarming: the app is App Router +
Turbopack, so it is in range. But the auth gate does not live in middleware.
`src/app/dashboard/layout.tsx:11-18` runs its own `supabase.auth.getUser()` and
`redirect("/auth/otp")`, and every API route runs its own `resolveUserId()`. What a
bypass *would* defeat is the `/api/` origin guard at `src/proxy.ts:33-42` and the CSP
header. Real, but defence-in-depth — consistent with how this app is layered. It is
a reason to ship the bump promptly, not a reason to panic.

### Branch prepared: `chore/next-16.3.1` (local, **not pushed**)

Commit `dd7ec8d`, off `main` at `21960be`. Two files: `package.json`,
`package-lock.json`.

- `next` `16.2.7` → `16.3.1`
- `eslint-config-next` `16.2.7` → `16.3.1` (kept in lockstep; both were pinned exact)
- plus a follow-on `npm audit fix` for `brace-expansion` and `js-yaml` — both
  transitive dev-only dependencies of the eslint toolchain, no direct dependency
  changed

### Verified on that branch

| Gate | Before (`main`) | After |
|---|---|---|
| `npm audit` | 6 high | **0 vulnerabilities** |
| `npm run typecheck` | clean | **clean** |
| `npx vitest run` | 130/130 | **130/130, 19 files** |
| `npm run build` | passes | **passes** — `▲ Next.js 16.3.1 (Turbopack)`, 44/44 static pages, 6.7 s |
| `npm run lint` | 0 errors, 15 warnings | **0 errors, 18 warnings** |

The three new warnings all come from one new rule,
`@next/next/no-location-assign-relative-destination` — `BrokerView.tsx:89`,
`BrokerView.tsx:94`, `SignOutButton.tsx:13`. Zero warnings disappeared. Left as-is
deliberately: swapping `window.location.href` for `router.push()` changes navigation
semantics after sign-out and after the broker-token redirect, which is a separate
change deserving its own smoke test.

**Runtime smoke, against real production data** (dev server on 16.3.1, `DEV_USER_ID`
bypass, **read-only — no data was created or modified**):

- Pipeline board: 14 deals, ₱49.6M, all 8 stage columns render, developer and stage
  filters present. Peso formatting correct, so the centavo boundary survives.
- Contacts: 17 contacts render.
- Deal detail: Overview / Docs / Commission / Activity tabs, buyer info, property
  details, unit price `3,200,000 PHP`.
- **Zero console errors and zero console warnings** across all three.

### Still needs a human before merge

From the plan's smoke list, minus what automation covered:

1. **Cross-column drag on the pipeline board.** dnd-kit needs intermediate pointer
   moves and the browser tool emits one — the same limitation carried over from
   Phase 3. Drag a deal between stages; confirm the optimistic update *and* the
   rollback on failure.
2. **Contact creation.** A write path; deliberately not exercised, since the dev
   server was pointed at the production database.
3. **Login via the real OTP flow.** The smoke test used the `DEV_USER_ID` bypass.
4. **Sheet / FollowUpDrawer Esc behaviour** — the `Sheet.tsx` focus-trap timing that
   Phase 3 flagged for manual verification. A framework minor is exactly the kind of
   change that could disturb it.
5. ~~Photo upload~~ — **not applicable.** There are zero `.storage` calls in `src/`;
   photo upload does not exist in code.

### Suggested route

Push `chore/next-16.3.1` → the preview deployment builds (and is SSO-protected) →
run the four checks above against the preview URL → merge. That is the plan's own
"deliberately, on its own PR, with a manual smoke test", using the preview surface
rather than a local dev server.

---

## What Phase 5 does *not* resolve

Carried forward, unchanged:

- **Phase 0's backup blocker is still open.** Supabase org on Free, no daily backups,
  no PITR, on a database holding real PII for ~10 beta users. The one manual snapshot
  is from 2026-07-29 and predates the 2026-08-04 Phase 4 migrations.
- **Phase 4 dashboard leftovers**: leaked-password protection still needs enabling in
  Auth → Password, and production session/JWT expiry, refresh-token rotation, email
  templates and MFA are still unaudited.
