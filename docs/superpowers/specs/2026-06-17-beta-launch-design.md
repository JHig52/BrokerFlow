# Beta Launch Design — BrokerFlow
**Date:** 2026-06-17

## Goal
Ship a beta to the first 10 real Philippine real estate agents before next week. Give them one month free access with zero friction — no payment, no manual unlocking, no code typing.

---

## What We're Building

A single shared invite link: `brokerflow.com/i/beta`

You post this link wherever your agents are (Viber groups, FB groups, DMs). First 10 agents to sign up through it get 30 days of full Pro access automatically. The 11th person and beyond gets redirected to the normal checkout.

---

## User Flow

1. Agent taps `brokerflow.com/i/beta`
2. App stores the beta code in a cookie and redirects to `/auth` (normal phone OTP signup)
3. Agent enters phone number → enters OTP → verified
4. On OTP success, server detects the pending beta cookie → checks if slots remain (< 10 redemptions) → marks it redeemed → sets `is_unlocked = true` and `beta_expires_at = now + 30 days` on their profile
5. Agent lands directly on `/dashboard` — fully unlocked, no paywall ever shown

**Slot full (11th+ person):** Step 4 finds `redeemed_count >= 10` → skips unlock → agent hits the normal paywall

**Cookie cleared / returning agent:** If an already-signed-up agent revisits `/i/beta`, they're just redirected to `/auth` or `/dashboard` — no double redemption

---

## Data Model

### New table: `beta_codes`
Stores the single beta campaign.

| column | type | notes |
|---|---|---|
| id | uuid | primary key |
| code | text | `'beta'` — unique |
| max_redemptions | int | `10` |
| redeemed_count | int | starts at `0`, increments on each redemption |
| active | boolean | lets you kill the campaign instantly |
| created_at | timestamptz | |

### New table: `beta_redemptions`
One row per agent who redeemed.

| column | type | notes |
|---|---|---|
| id | uuid | primary key |
| code_id | uuid | FK → beta_codes |
| user_id | uuid | FK → auth.users, unique (one redemption per agent) |
| redeemed_at | timestamptz | |
| expires_at | timestamptz | `redeemed_at + interval '30 days'` |

### Addition to `profiles`
```sql
alter table profiles add column beta_expires_at timestamptz;
```

---

## Expiry Logic

`getUserPlanId()` in `src/lib/subscription.ts` already drives all gating. We extend it:

- If `is_unlocked = true` AND `beta_expires_at` is in the future → return `"pro"` (same as today)
- If `is_unlocked = true` AND `beta_expires_at` is in the past → flip `is_unlocked = false`, return `null` (lazy expiry — no cron job needed)
- If `is_unlocked = true` AND `beta_expires_at` is null → paid user, return `"pro"` (backward compat)

No scheduled jobs. Expiry is checked lazily on each login/page load. Simplest possible approach.

---

## New Routes

| route | purpose |
|---|---|
| `GET /i/beta` | Stores cookie `pending_beta_code=beta`, redirects to `/auth` |
| `POST /api/beta/redeem` | Called after OTP success — validates code, checks slots, redeems, unlocks |

---

## Fallback

A small "Got a beta code?" link on `/checkout` that expands a text input. Covers the edge case where an agent clears cookies mid-signup or gets the raw code pasted in a group chat.

---

## Out of Scope
- Multiple beta campaigns / different codes per agent
- Email notifications on expiry (agents hit the paywall — that's the reminder)
- Admin dashboard for tracking redemptions (use Supabase dashboard directly)
- Expo / mobile app (web first)

---

## Success Criteria
- 10 agents onboarded within the week
- Each gets a full 30 days of Pro access from their signup date
- Zero manual Supabase flipping required after the link goes live
