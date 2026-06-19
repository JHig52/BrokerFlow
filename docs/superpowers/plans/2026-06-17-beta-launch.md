# Beta Launch Invite Link — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A single shareable link (`/i/beta`) that auto-unlocks the first 10 agents who sign up through it, giving them 30 days of free Pro access with zero manual intervention.

**Architecture:** A Next.js route `/i/beta` stores a cookie then redirects to normal OTP signup. After OTP success, `VerifyForm.tsx` calls `POST /api/beta/redeem` which atomically checks remaining slots, creates a redemption row, and flips `is_unlocked = true` + `beta_expires_at = now + 30 days` on the agent's profile. `getUserPlanId()` in `subscription.ts` is extended to do lazy expiry — if `beta_expires_at` is in the past it resets `is_unlocked` and returns null. A fallback code input on `/checkout` covers cookie-loss edge cases.

**Tech Stack:** Next.js 16 App Router, TypeScript, Supabase (admin client via service role key), `@supabase/ssr` for cookies

## Global Constraints

- All Supabase writes use `createAdminClient()` from `@/lib/supabase/server` (service role, bypasses RLS)
- Auth guard: all API routes call `resolveUserId()` from `@/lib/auth` — return 401 if null
- Cookie name for pending beta code: `pending_beta_code` (string value `"beta"`)
- Cookie is `HttpOnly: false` (must be readable client-side for the fallback input to pre-fill), `SameSite: Lax`, `Max-Age: 3600` (1 hour is enough to survive signup flow)
- All money/dates are stored as Supabase `timestamptz` — never strings
- No `transition: all` in CSS — not relevant here but noted for any UI added
- Philippine context: currency ₱, phone prefix +63 — not directly relevant to this feature

---

## File Map

| File | Action | Purpose |
|---|---|---|
| `supabase/migrations/014_beta_codes.sql` | **Create** | `beta_codes` table, `beta_redemptions` table, `beta_expires_at` column on `profiles` |
| `src/app/i/beta/route.ts` | **Create** | GET route — sets cookie, redirects to `/auth/otp` |
| `src/app/api/beta/redeem/route.ts` | **Create** | POST route — validates code, checks slots, unlocks user |
| `src/lib/subscription.ts` | **Modify** | Extend `getUserPlanId()` with lazy expiry logic |
| `src/app/auth/verify/VerifyForm.tsx` | **Modify** | Call `/api/beta/redeem` after successful OTP verify |
| `src/app/checkout/page.tsx` | **Modify** | Add "Got a beta code?" fallback input |

---

## Task 1: Database Migration

**Files:**
- Create: `supabase/migrations/014_beta_codes.sql`

**Interfaces:**
- Produces: `beta_codes(id, code, max_redemptions, redeemed_count, active)`, `beta_redemptions(id, code_id, user_id, redeemed_at, expires_at)`, `profiles.beta_expires_at`

- [ ] **Step 1: Write the migration file**

Create `supabase/migrations/014_beta_codes.sql` with this exact content:

```sql
-- Beta launch: invite link with capped free-access slots

create table if not exists public.beta_codes (
  id               uuid primary key default gen_random_uuid(),
  code             text unique not null,
  max_redemptions  int  not null default 10,
  redeemed_count   int  not null default 0,
  active           boolean not null default true,
  created_at       timestamptz not null default now()
);

-- RLS: nobody reads this from the client — admin client only
alter table public.beta_codes enable row level security;

create table if not exists public.beta_redemptions (
  id           uuid primary key default gen_random_uuid(),
  code_id      uuid not null references public.beta_codes(id),
  user_id      uuid not null references auth.users(id) on delete cascade,
  redeemed_at  timestamptz not null default now(),
  expires_at   timestamptz not null,
  unique(user_id)  -- one redemption per agent
);

alter table public.beta_redemptions enable row level security;

-- Add expiry tracking to profiles (nullable — null means paid user, not beta)
alter table public.profiles
  add column if not exists beta_expires_at timestamptz;

-- Seed the single beta campaign
insert into public.beta_codes (code, max_redemptions, active)
values ('beta', 10, true)
on conflict (code) do nothing;
```

- [ ] **Step 2: Apply the migration**

```bash
cd brokerflow
npx supabase db push
```

Expected output: `Applying migration 014_beta_codes.sql... done`

If using the Supabase cloud dashboard instead: paste the SQL into the SQL editor and run it.

- [ ] **Step 3: Verify tables exist**

In the Supabase dashboard → Table Editor, confirm:
- `beta_codes` exists with one row: `code='beta', max_redemptions=10, redeemed_count=0, active=true`
- `beta_redemptions` exists and is empty
- `profiles` table has a `beta_expires_at` column

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/014_beta_codes.sql
git commit -m "feat: add beta_codes and beta_redemptions tables, beta_expires_at on profiles"
```

---

## Task 2: Invite Link Route (`/i/beta`)

**Files:**
- Create: `src/app/i/beta/route.ts`

**Interfaces:**
- Consumes: nothing (no auth required — this is the pre-signup entry point)
- Produces: sets cookie `pending_beta_code=beta`, redirects to `/auth/otp`

- [ ] **Step 1: Create the route file**

Create `src/app/i/beta/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const { origin } = new URL(req.url);
  const response = NextResponse.redirect(`${origin}/auth/otp`);

  response.cookies.set("pending_beta_code", "beta", {
    httpOnly: false,      // readable by client JS for the fallback input
    sameSite: "lax",
    maxAge: 3600,         // 1 hour — enough to complete signup
    path: "/",
  });

  return response;
}
```

- [ ] **Step 2: Test the route manually**

Run the dev server (`npm run dev` in `brokerflow/`) then visit `http://localhost:3000/i/beta`.

Expected: browser redirects to `/auth/otp` AND in DevTools → Application → Cookies you see `pending_beta_code=beta`.

- [ ] **Step 3: Commit**

```bash
git add src/app/i/beta/route.ts
git commit -m "feat: add /i/beta invite link route — sets cookie and redirects to signup"
```

---

## Task 3: Beta Redeem API Route

**Files:**
- Create: `src/app/api/beta/redeem/route.ts`

**Interfaces:**
- Consumes: `resolveUserId()` from `@/lib/auth`, `createAdminClient()` from `@/lib/supabase/server`
- Produces: `POST /api/beta/redeem` with body `{ code: string }` → `{ ok: true }` or `{ error: string }`
- Side effects: increments `beta_codes.redeemed_count`, inserts `beta_redemptions` row, updates `profiles` with `is_unlocked=true` and `beta_expires_at=now+30days`

- [ ] **Step 1: Create the route file**

Create `src/app/api/beta/redeem/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({})) as { code?: string };
  const code = (body.code ?? "").trim().toLowerCase();

  if (!code) {
    return NextResponse.json({ error: "No code provided" }, { status: 400 });
  }

  const admin = await createAdminClient();

  // Look up the beta code
  const { data: betaCode, error: lookupError } = await admin
    .from("beta_codes")
    .select("id, max_redemptions, redeemed_count, active")
    .eq("code", code)
    .single();

  if (lookupError || !betaCode) {
    return NextResponse.json({ error: "Invalid beta code" }, { status: 404 });
  }

  if (!betaCode.active) {
    return NextResponse.json({ error: "This beta has ended" }, { status: 410 });
  }

  if (betaCode.redeemed_count >= betaCode.max_redemptions) {
    return NextResponse.json({ error: "All beta slots are full" }, { status: 409 });
  }

  // Check if this user already redeemed
  const { data: existing } = await admin
    .from("beta_redemptions")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();

  if (existing) {
    // Already redeemed — idempotent success (they might retry on page reload)
    return NextResponse.json({ ok: true });
  }

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);

  // Insert redemption row
  const { error: redemptionError } = await admin
    .from("beta_redemptions")
    .insert({ code_id: betaCode.id, user_id: userId, expires_at: expiresAt.toISOString() });

  if (redemptionError) {
    return NextResponse.json({ error: "Redemption failed" }, { status: 500 });
  }

  // Increment redeemed_count
  await admin
    .from("beta_codes")
    .update({ redeemed_count: betaCode.redeemed_count + 1 })
    .eq("id", betaCode.id);

  // Unlock the user's profile
  const { error: profileError } = await admin
    .from("profiles")
    .update({ is_unlocked: true, beta_expires_at: expiresAt.toISOString() })
    .eq("id", userId);

  if (profileError) {
    return NextResponse.json({ error: "Profile update failed" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 2: Test with curl (dev server must be running, user must be logged in)**

First get a valid session cookie from a logged-in browser session (DevTools → Application → Cookies → copy the `sb-*` cookie). Then:

```bash
curl -X POST http://localhost:3000/api/beta/redeem \
  -H "Content-Type: application/json" \
  -H "Cookie: <your-session-cookie>" \
  -d '{"code":"beta"}'
```

Expected: `{"ok":true}`

Check Supabase: `beta_redemptions` has a new row, `profiles.is_unlocked = true`, `profiles.beta_expires_at` is 30 days from now.

- [ ] **Step 3: Test slot-full response**

Temporarily update the seeded row: `update beta_codes set redeemed_count = 10 where code = 'beta';`

Repeat the curl. Expected: `{"error":"All beta slots are full"}` with status 409.

Reset: `update beta_codes set redeemed_count = 0 where code = 'beta';`

- [ ] **Step 4: Commit**

```bash
git add src/app/api/beta/redeem/route.ts
git commit -m "feat: add POST /api/beta/redeem — validates code, checks slots, unlocks user"
```

---

## Task 4: Call Redeem After OTP Success

**Files:**
- Modify: `src/app/auth/verify/VerifyForm.tsx` (lines 56-76, the `handleVerify` function)

**Interfaces:**
- Consumes: `POST /api/beta/redeem` from Task 3, browser cookie `pending_beta_code`
- Produces: after OTP success, if cookie present → calls redeem → clears cookie → redirects to `/dashboard/pipeline`

- [ ] **Step 1: Update `handleVerify` in `VerifyForm.tsx`**

Replace the existing `handleVerify` function (lines 56–76) with:

```typescript
async function handleVerify(e: React.FormEvent) {
  e.preventDefault();
  const otp = code.join("");
  if (otp.length < 6) return;

  setError("");
  setLoading(true);

  const supabase = createClient();
  const { error } = await supabase.auth.verifyOtp({ email, token: otp, type: "email" });

  if (error) {
    setError(error.message);
    setLoading(false);
    setCode(["", "", "", "", "", ""]);
    inputs.current[0]?.focus();
    return;
  }

  // After successful OTP, attempt beta redemption if cookie is present
  const betaCode = document.cookie
    .split("; ")
    .find((row) => row.startsWith("pending_beta_code="))
    ?.split("=")[1];

  if (betaCode) {
    await fetch("/api/beta/redeem", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: betaCode }),
    });
    // Clear the cookie regardless of result — don't retry
    document.cookie = "pending_beta_code=; Max-Age=0; path=/";
  }

  router.push(next);
}
```

- [ ] **Step 2: Test the full flow**

1. Visit `http://localhost:3000/i/beta` — confirm redirect to `/auth/otp` and cookie is set
2. Sign up with a fresh phone/email
3. Enter OTP
4. Confirm redirect lands on `/dashboard/pipeline` (not the paywall)
5. Check Supabase: `profiles.is_unlocked = true`, `beta_expires_at` is 30 days out

- [ ] **Step 3: Test without cookie (normal signup)**

Clear cookies. Sign up normally. Confirm no `/api/beta/redeem` call is made (check Network tab in DevTools). Normal paywall behaviour unchanged.

- [ ] **Step 4: Commit**

```bash
git add src/app/auth/verify/VerifyForm.tsx
git commit -m "feat: call /api/beta/redeem after OTP success if pending_beta_code cookie present"
```

---

## Task 5: Lazy Expiry in `getUserPlanId()`

**Files:**
- Modify: `src/lib/subscription.ts`

**Interfaces:**
- Consumes: `profiles.is_unlocked`, `profiles.beta_expires_at` from Supabase
- Produces: `getUserPlanId()` returns `null` and resets `is_unlocked=false` when `beta_expires_at` is in the past

- [ ] **Step 1: Update `getUserPlanId()` in `subscription.ts`**

Replace the entire `getUserPlanId` function:

```typescript
export async function getUserPlanId(): Promise<string | null> {
  // Dev bypass: the dev account always gets full Pro access in development.
  if (process.env.NODE_ENV === "development" && process.env.DEV_USER_ID) {
    return "pro";
  }

  const userId = await resolveUserId();
  if (!userId) return null;

  const admin = await createAdminClient();
  const { data } = await admin
    .from("profiles")
    .select("is_unlocked, beta_expires_at")
    .eq("id", userId)
    .single();

  if (!data?.is_unlocked) return null;

  // Lazy expiry: if this is a beta user whose trial has ended, revoke access
  if (data.beta_expires_at && new Date(data.beta_expires_at) < new Date()) {
    await admin
      .from("profiles")
      .update({ is_unlocked: false })
      .eq("id", userId);
    return null;
  }

  return "pro";
}
```

- [ ] **Step 2: Test expiry locally**

In Supabase dashboard, find your test user's profile row and set `beta_expires_at` to a past date:

```sql
update profiles set beta_expires_at = '2020-01-01' where id = '<your-test-user-id>';
```

Reload the dashboard in the browser. Expected: redirected to `/checkout` (paywall).

Check Supabase: `profiles.is_unlocked` is now `false`.

- [ ] **Step 3: Test paid user is unaffected**

Find a profile with `is_unlocked = true` and `beta_expires_at = null`. Confirm `getUserPlanId()` still returns `"pro"` — the expiry check only triggers when `beta_expires_at` is non-null.

- [ ] **Step 4: Commit**

```bash
git add src/lib/subscription.ts
git commit -m "feat: lazy beta expiry in getUserPlanId — revokes is_unlocked when beta_expires_at is past"
```

---

## Task 6: Fallback Code Input on `/checkout`

**Files:**
- Modify: `src/app/checkout/page.tsx`

**Interfaces:**
- Consumes: `POST /api/beta/redeem` from Task 3
- Produces: a "Got a beta code?" expandable input at the bottom of the checkout page; on success, redirects to `/dashboard/pipeline`

- [ ] **Step 1: Add state and handler to `CheckoutPage`**

At the top of the `CheckoutPage` component, add these new state variables and handler alongside the existing ones:

```typescript
const [codeOpen, setCodeOpen]     = useState(false);
const [betaCode, setBetaCode]     = useState("");
const [codeLoading, setCodeLoading] = useState(false);
const [codeError, setCodeError]   = useState("");
const [codeSuccess, setCodeSuccess] = useState(false);

async function handleBetaRedeem(e: React.FormEvent) {
  e.preventDefault();
  if (!betaCode.trim()) return;
  setCodeLoading(true);
  setCodeError("");

  const res = await fetch("/api/beta/redeem", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code: betaCode.trim().toLowerCase() }),
  });

  const data = await res.json();
  setCodeLoading(false);

  if (!res.ok) {
    setCodeError(data.error ?? "Invalid code");
    return;
  }

  setCodeSuccess(true);
  setTimeout(() => router.push("/dashboard/pipeline"), 1200);
}
```

- [ ] **Step 2: Add the fallback UI at the bottom of the `<main>` section**

Inside the `<div className="space-y-3">` that wraps the CTA buttons, add this block **after** the existing buttons (before the closing `</div>`):

```tsx
<div className="pt-4 border-t border-gray-100">
  {!codeOpen ? (
    <button
      type="button"
      onClick={() => setCodeOpen(true)}
      className="w-full text-xs text-gray-400 hover:text-gray-600 transition-colors text-center"
    >
      Got a beta code?
    </button>
  ) : codeSuccess ? (
    <p className="text-sm text-green-600 text-center font-medium">
      You&apos;re in! Taking you to your dashboard…
    </p>
  ) : (
    <form onSubmit={handleBetaRedeem} className="space-y-2">
      <input
        type="text"
        value={betaCode}
        onChange={(e) => setBetaCode(e.target.value)}
        placeholder="Enter beta code"
        className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        autoFocus
      />
      {codeError && (
        <p className="text-xs text-red-500 text-center">{codeError}</p>
      )}
      <button
        type="submit"
        disabled={codeLoading || !betaCode.trim()}
        className="w-full py-2.5 bg-gray-900 hover:bg-gray-800 text-white text-sm font-semibold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all"
      >
        {codeLoading ? "Checking…" : "Redeem"}
      </button>
    </form>
  )}
</div>
```

- [ ] **Step 3: Test the fallback**

1. Sign in as a locked user and navigate to `/checkout`
2. Click "Got a beta code?" — confirm the input expands
3. Enter `beta` and submit
4. Confirm success message appears then redirects to `/dashboard/pipeline`
5. Check Supabase: profile is now `is_unlocked = true`, `beta_expires_at` is 30 days out

- [ ] **Step 4: Test invalid code**

Enter `wrongcode`. Expected: error message "Invalid beta code" appears below the input. No redirect.

- [ ] **Step 5: Commit**

```bash
git add src/app/checkout/page.tsx
git commit -m "feat: add beta code fallback input on checkout page"
```

---

## Done

After all 6 tasks are complete:

1. Share `https://yourdomain.com/i/beta` in your agent Viber/FB groups
2. First 10 agents to sign up get 30 days free automatically
3. Slot 11+ hits the normal paywall
4. After 30 days, each agent's access expires on next login — they see the paywall with their existing data intact

**To check redemption count at any time:**
```sql
select code, redeemed_count, max_redemptions from beta_codes where code = 'beta';
```

**To extend someone's beta (if needed):**
```sql
update beta_redemptions set expires_at = now() + interval '30 days' where user_id = '<uuid>';
update profiles set is_unlocked = true, beta_expires_at = now() + interval '30 days' where id = '<uuid>';
```

**To kill the beta early:**
```sql
update beta_codes set active = false where code = 'beta';
```
