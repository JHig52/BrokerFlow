# BrokerFlow PH — Build Guide for Claude Code

## What We're Building
A mobile-first pipeline and operations tool for independent Philippine real estate agents.
Agents manage leads across multiple developers, track buyer documents, calculate commissions,
and get follow-up reminders — all in one place.

See [PRODUCT.md](./PRODUCT.md) for current product truth (users, scope, design principles).

## Tech Stack
- **Framework:** Next.js 16 (App Router) + TypeScript
- **Database + Auth:** Supabase — email OTP + Google sign-in, RLS. No realtime subscriptions;
  the app uses API calls and polling.
- **Mobile:** none yet — responsive web only (desktop + mobile browser). Expo/React Native and
  native push notifications are future work, not started.
- **Payments:** LemonSqueezy (cards/subscriptions) + GCash manual unlock flow — **dormant during
  beta, see Monetization status below**
- **Styling:** Tailwind CSS
- **PDF Parsing:** Make.com + Google Document AI (external, no code needed)
- **Deployment:** Vercel, connected to this GitHub repo — pushes to `main` auto-deploy to
  production (`https://brokerflow-two.vercel.app`). No manual `vercel --prod` needed.

## Rules
- Always check the current phase before adding new features
- Build one phase fully before starting the next
- Every screen must work with placeholder data before wiring to Supabase
- Commission data is private — never sync to other users unless agent explicitly exports
- Mobile-first layouts — design for 390px width minimum
- Philippine context: phone numbers use +63 prefix, currency is ₱ (PHP)

---

## Current Status
**Free closed beta.** `NEXT_PUBLIC_FREE_BETA_MODE=true` in `.env.local` makes `getUserPlanId()`
(`src/lib/subscription.ts`) return `"pro"` for every authenticated user, computed fresh on every
call and never written to `profiles.is_unlocked` — unsetting the flag instantly restores real
per-user gating with no data to revert. All paywall UI (`UpgradeGate`, `BlurGate`,
`SoftUpgradeModal`, `FreeLimitModal`, `PerDealPrompt`, the Settings "Billing" nav row, the "Free
plan" sidebar card, the per-deal ₱199 checkout prompt) has been **deleted**, since it was
permanently unreachable dead code under this flag. The billing/payment backend (checkout page,
LemonSqueezy webhook, GCash unlock + admin-verify routes, `/dashboard/settings/billing`) is left
in place but unlinked from the main app — orphaned, not deleted, so gating can be reintroduced
post-beta by flipping the flag back and rebuilding the removed UI with current pricing. Do not
re-add `isFree`/`isUnlocked`/`UpgradeGate`-style gating to any screen while this flag is true.

Core beta features: pipeline, contacts, deal detail, documents, follow-ups, commission
calculations, and manual inventory. Follow-ups are free — nothing in the current beta is gated.

**Correction (2026-08-04): photo upload does NOT exist in code.** There are zero `.storage` calls,
zero file inputs, and zero `photo_urls` references anywhere in `src/`, and the `inventory-photos`
bucket holds 0 objects. Only the bucket and its policies exist. Treat the paragraph below as
describing CSV import and broker/teams only.

**CSV inventory import, photo upload, and broker invites/teams exist in code and have applied
migrations, but are slated to be hidden from the beta product** (a separate, not-yet-started
follow-up pass — see `src/app/dashboard/inventory/page.tsx` for the CSV/photo UI and
`src/app/dashboard/settings/page.tsx` / `src/app/dashboard/team` / `src/app/dashboard/broker` for
team/broker UI). Do not build on top of these as if they're confirmed in-scope, and do not
casually rip them out either — hiding them is a deliberate, separate task.

Supabase Schema
**Source of truth: `supabase/migrations/*.sql`** — do not trust prose schemas; they drift.
Key facts as implemented:

- `deals` uses `buyer_name` / `buyer_phone` (NOT `client_name`), `project` + `unit_no`, and
  `unit_price` **bigint in centavos**.
- The reservation stage id is `reservation_fee_paid`.
- Plan ids: `solo_monthly`, `solo_yearly`, `per_deal`, `team`, `brokerage` (see
  `src/types/plans.ts`) — relevant only if/when payment gating is reintroduced post-beta.
- Access is controlled by `profiles.is_unlocked` (boolean) — not subscription rows — again only
  relevant post-beta; during free beta everyone resolves to `"pro"` regardless of this column.
- Money is always integer centavos end to end.
- Other tables: `profiles`, `inventory`, `broker_invites`, `broker_agent_links`, `webhook_events`,
  `deal_charges`, `beta_codes`, `beta_redemptions`, `audit_events`.

---

## Build History

The phase-by-phase build log (what was built, in what order) has moved to
[`docs/archive/revamp/`](./docs/archive/revamp/) and [`docs/revamp/phase-9d-release-report.md`](./docs/revamp/phase-9d-release-report.md)
(latest release report, current). Treat those as historical record, not a live task list — this
file's "Current Status" section above is the up-to-date summary.

## Known Follow-ups
- [ ] Hide CSV inventory import, photo upload, and broker/team features from the beta product
- [ ] Remove non-functional dark mode
- [ ] Test on a real Android/iOS device for mobile layout issues
- [ ] Connect custom domain
- [ ] Set up error monitoring (Sentry free tier)
- [ ] Dead `FREE_DEAL_LIMIT` constant in `src/lib/subscription.ts` is unused but not deleted
