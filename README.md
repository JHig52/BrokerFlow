# BrokerFlow

A lead and pipeline management web app for independent Philippine real estate agents.

## What it does

Core beta features:

- **Pipeline board** — Kanban-style deal tracking across 8 stages (from new lead through reservation, financing, and turnover), with drag-and-drop and filtering by developer/stage.
- **Contacts & CRM** — searchable contact records with a structured interaction log (calls, visits, messages) and next-action follow-up reminders.
- **Deal detail & documents** — per-deal client/property info, activity timeline, and a document checklist that adapts to financing type (bank loan, in-house, Pag-IBIG).
- **Manual inventory** — property listing inventory with manual entry and verification tracking.
- **Commission calculator** — computes net commission (gross → co-broker split → withholding tax → VAT) with PDF export, kept private to each agent.
- **Follow-up reminders** — free, no gating.
- **Email OTP + Google sign-in** — Supabase auth. Each agent sees only their own data; see the note on how that is actually enforced under [Development](#development).

## Tech stack

- **Next.js (App Router) + React** — server-rendered UI, API routes, and client components.
- **Supabase** — Postgres database, email OTP + Google OAuth authentication, and row-level security policies. The app uses API calls and polling, not realtime subscriptions.
- **Vercel** — hosting and deployment.

## Development

New here? Read [HANDOFF.md](HANDOFF.md) first — it is the full engineering handoff. The one thing
to internalise before touching `src/app/api/**`:

> RLS is enabled on every table, but it is **not** what isolates tenants at runtime. Every API
> route uses the Supabase **service-role** client, which bypasses RLS, and re-implements ownership
> by hand with `.eq("user_id", userId)`. Removing one of those filters is a cross-tenant data
> breach that no policy will catch.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build (also validates Next.js route types) |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` against `tsconfig.typecheck.json` |
| `npm test` | Vitest |

`npm run typecheck` uses a source-only TypeScript config on purpose. The base `tsconfig.json`
includes Next's generated route types (`.next/types`, `.next/dev/types`) so editors get typed-route
checking, but those are build artifacts that go stale on any branch switch and then report
`TS2307` errors against files nobody wrote. Excluding them makes the script deterministic — you no
longer need `rm -rf .next` first — and route types are still validated by `npm run build`, where
they are regenerated fresh.

### CI

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every pull request and on push to
`main`: `npm ci`, then lint, typecheck, and tests.

**CI is advisory, not enforcing.** This repo is private on a GitHub Free plan, where the
branch-protection and rulesets APIs return 403 — required status checks cannot be turned on. And
`main` is Git-connected to Vercel, so **a push to `main` deploys to production**. Nothing blocks a
merge or a deploy on a red run; someone has to look. Each run writes a summary to the Actions tab.

Typecheck and tests are hard gates. Lint is currently non-blocking because it starts from a known
baseline of 5 errors / 19 warnings; once those are fixed, remove the `continue-on-error` line in
the workflow so it becomes a real gate.

## Status

Free closed beta. No payments or subscriptions are active — the product is 100% free for all beta users.

## Screenshots

| Pipeline board | Inventory |
| --- | --- |
| ![Pipeline board](docs/screenshots/pipeline.png) | ![Inventory](docs/screenshots/inventory.png) |

| New deal | Features |
| --- | --- |
| ![New deal form](docs/screenshots/new-deal.png) | ![Features overview](docs/screenshots/features.png) |
