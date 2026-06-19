# Phase 9F — Monetization Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove feature gates from the core workflow (unlimited deals, full commission calculator), make the annual plan visible and prominent, and update the checkout/billing UI to reflect the new trust-first funnel.

**Architecture:** The `solo_yearly` plan already exists in `src/types/plans.ts`. Free tier gate is enforced in `POST /api/deals` via `FREE_DEAL_LIMIT`. Removing the gate is a one-line change. No schema changes required. The billing page currently points to LemonSqueezy for card payments.

**Tech Stack:** Next.js 16 App Router · TypeScript · Tailwind CSS · Vitest

## Global Constraints

- Per-deal ₱199 charge at `turned_over` is KEPT — it's the right monetisation moment.
- `solo_yearly` plan already defined at ₱4,299/year (≈2 months free vs ₱499×12=₱5,988).
- Commission calculator already stays local — no API gate needed.
- Subscription check uses `is_unlocked` boolean on `profiles` — plan structure is already binary (free / unlocked).

---

## File Map

| Action | Path | Responsibility |
|--------|------|----------------|
| Modify | `src/lib/subscription.ts` | Set FREE_DEAL_LIMIT to Infinity (or remove the limit check) |
| Modify | `src/app/api/deals/route.ts` | Remove free-tier deal-count gate from POST handler |
| Modify | `src/components/pipeline/PipelineBoard.tsx` | Remove deal-count UI (limit badge, upgrade CTA, FreeLimitModal) |
| Modify | `src/app/checkout/page.tsx` | Highlight annual plan; add "value" framing; reorder plans |
| Modify | `src/components/checkout/PlanCard.tsx` | Show annual savings calculation; badge "Best Value" on yearly |
| Modify | `src/components/billing/BillingView.tsx` | Remove reference to locked-feature messaging |
| Create | `src/test/monetization.test.ts` | Verify free limit is gone and annual plan data is correct |

---

### Task 1: Tests first — verify current state and expected new state

**Files:**
- Create: `src/test/monetization.test.ts`

- [ ] **Step 1: Write tests**

Create `src/test/monetization.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { PLANS, formatPhp } from "@/types/plans";
import { FREE_DEAL_LIMIT, isFree } from "@/lib/subscription";

describe("FREE_DEAL_LIMIT", () => {
  it("is Infinity after the monetization fix", () => {
    expect(FREE_DEAL_LIMIT).toBe(Infinity);
  });
});

describe("isFree", () => {
  it("returns true for null planId", () => {
    expect(isFree(null)).toBe(true);
  });
  it("returns false for pro", () => {
    expect(isFree("pro")).toBe(false);
  });
});

describe("annual plan", () => {
  it("solo_yearly plan exists in PLANS", () => {
    const yearly = PLANS.find((p) => p.id === "solo_yearly");
    expect(yearly).toBeDefined();
  });

  it("solo_yearly saves at least 1 month vs monthly * 12", () => {
    const monthly = PLANS.find((p) => p.id === "solo_monthly")!;
    const yearly  = PLANS.find((p) => p.id === "solo_yearly")!;
    expect(yearly.price).toBeLessThan(monthly.price * 12);
  });

  it("formatPhp formats centavos correctly", () => {
    expect(formatPhp(49900)).toBe("₱499");
    expect(formatPhp(429900)).toBe("₱4,299");
  });
});
```

- [ ] **Step 2: Run — expect FREE_DEAL_LIMIT test to FAIL (it's still 5)**

```bash
npx vitest run src/test/monetization.test.ts
```

Expected: FAIL on `FREE_DEAL_LIMIT` test — confirms we haven't made the change yet.

- [ ] **Step 3: Commit the test**

```bash
git add src/test/monetization.test.ts
git commit -m "test: add monetization fix tests (RED — FREE_DEAL_LIMIT not yet changed)"
```

---

### Task 2: Remove the free deal limit

**Files:**
- Modify: `src/lib/subscription.ts`
- Modify: `src/app/api/deals/route.ts`

- [ ] **Step 1: Update FREE_DEAL_LIMIT**

Open `src/lib/subscription.ts`. Change:

```typescript
export const FREE_DEAL_LIMIT = 5;
```

to:

```typescript
export const FREE_DEAL_LIMIT = Infinity;
```

- [ ] **Step 2: Remove the limit gate from the deals POST route**

Open `src/app/api/deals/route.ts`. Remove the entire free-tier count check block (lines roughly 62–86):

```typescript
// DELETE this entire block:
const planId = await getUserPlanId();
if (isFree(planId)) {
  const admin = await createAdminClient();
  const baseCountQuery = admin
    .from("deals")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .neq("stage", "turned_over");

  let { count, error: countErr } = await baseCountQuery
    .is("deleted_at", null)
    .is("archived_at", null);

  if (countErr?.message?.includes("does not exist")) {
    ({ count } = await baseCountQuery);
  }

  if ((count ?? 0) >= FREE_DEAL_LIMIT) {
    return NextResponse.json(
      { error: "free_limit_reached", limit: FREE_DEAL_LIMIT },
      { status: 402 }
    );
  }
}
```

The POST route should now go directly from auth check to body validation.

- [ ] **Step 3: Run the tests to confirm they pass**

```bash
npx vitest run src/test/monetization.test.ts
```

Expected: PASS on all tests.

- [ ] **Step 4: Commit**

```bash
git add src/lib/subscription.ts src/app/api/deals/route.ts
git commit -m "feat: remove free deal limit — unlimited deals for all users"
```

---

### Task 3: Remove deal-limit UI from PipelineBoard

**Files:**
- Modify: `src/components/pipeline/PipelineBoard.tsx`

- [ ] **Step 1: Read PipelineBoard.tsx**

Read `src/components/pipeline/PipelineBoard.tsx` to identify the limit-related UI.

- [ ] **Step 2: Remove limit-related state and UI**

Remove the following:
- `dealLimit` from the `Props` interface
- `showLimitModal` state and its setter
- The `isFree && dealLimit !== undefined && activeDealCount >= dealLimit` banner
- The "Add ({activeDealCount}/{dealLimit}) · Upgrade" conditional button — replace with the plain "+ Add Deal" button in all cases
- The `{showLimitModal && <FreeLimitModal ... />}` modal render
- The import of `FreeLimitModal` (keep `SoftUpgradeModal` for the follow-up upsell)

The "+ Add Deal" button should become unconditional:

```tsx
{view === "board" && (
  <button onClick={() => setShowAddDeal(true)}
    className="text-xs font-bold bg-blue-600 text-white px-3.5 py-1.5 rounded-full hover:bg-blue-700 active:scale-[0.96] transition-[transform,background-color] duration-150">
    + Add Deal
  </button>
)}
```

- [ ] **Step 3: Update callers of PipelineBoard**

Find where PipelineBoard is used (likely `src/app/dashboard/pipeline/page.tsx`). Remove `isFree` and `dealLimit` props if they were being passed.

- [ ] **Step 4: Test in browser**

Open `/dashboard/pipeline`. Verify "+ Add Deal" button shows for all users. No upgrade banners appear.

- [ ] **Step 5: Commit**

```bash
git add src/components/pipeline/PipelineBoard.tsx src/app/dashboard/pipeline/page.tsx
git commit -m "feat: remove deal-limit UI — pipeline board no longer gates deal creation"
```

---

### Task 4: Checkout page — highlight annual plan

**Files:**
- Modify: `src/app/checkout/page.tsx`
- Modify: `src/components/checkout/PlanCard.tsx`

- [ ] **Step 1: Read the checkout page and PlanCard**

Read `src/app/checkout/page.tsx` and `src/components/checkout/PlanCard.tsx`.

- [ ] **Step 2: Update PlanCard to show annual savings**

In `src/components/checkout/PlanCard.tsx`, find where the price is displayed. Add savings calculation for yearly plans:

```tsx
{plan.interval === "yearly" && (() => {
  const monthlyEquiv = PLANS.find((p) => p.id === "solo_monthly");
  if (!monthlyEquiv) return null;
  const saved = monthlyEquiv.price * 12 - plan.price;
  return (
    <p className="text-xs text-green-600 font-semibold mt-1">
      Save {formatPhp(saved)} vs monthly — that&apos;s 2 months free
    </p>
  );
})()}
```

Also ensure the `badge?: string` field is displayed. If `plan.badge` exists, render it as a chip above the plan name:

```tsx
{plan.badge && (
  <span className="text-[10px] font-bold uppercase tracking-wide text-blue-600 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full">
    {plan.badge}
  </span>
)}
```

- [ ] **Step 3: Reorder plans to show annual option prominently**

In the checkout page, filter and reorder the displayed plans so `solo_monthly` and `solo_yearly` appear first, with `solo_yearly` adjacent and visually connected:

```tsx
// Show plans in this order: solo_monthly, solo_yearly, per_deal, team, brokerage
const DISPLAY_ORDER: PlanId[] = ["solo_monthly", "solo_yearly", "per_deal", "team", "brokerage"];
const orderedPlans = DISPLAY_ORDER
  .map((id) => PLANS.find((p) => p.id === id))
  .filter(Boolean);
```

- [ ] **Step 4: Add per-deal value framing to PerDealPrompt**

Open `src/components/pipeline/PerDealPrompt.tsx`. Read the file. Add a commission estimate line next to the ₱199 charge message. The prompt already receives `dealName` — if you can pass `unitPrice` too, add:

```tsx
{unitPrice && (
  <p className="text-xs text-gray-500 mt-1">
    You earned approximately {formatPhp(unitPrice * 0.05)} on this deal — the ₱199 fee is {Math.round(199 / (unitPrice / 100 * 0.05) * 100)}% of your commission.
  </p>
)}
```

If `unitPrice` isn't available in the prompt, skip this step and note it as a follow-up.

- [ ] **Step 5: Test in browser**

Open `/checkout`. Verify:
- Solo Annual shows "Best Value" badge
- Savings amount ("Save ₱1,689") displays
- Annual plan is visually prominent alongside monthly

- [ ] **Step 6: Commit**

```bash
git add src/app/checkout/page.tsx src/components/checkout/PlanCard.tsx src/components/pipeline/PerDealPrompt.tsx
git commit -m "feat: highlight annual plan with savings badge and reorder checkout display"
```

---

### Task 5: Clean up billing page messaging

**Files:**
- Modify: `src/components/billing/BillingView.tsx`

- [ ] **Step 1: Read BillingView.tsx**

Read `src/components/billing/BillingView.tsx`.

- [ ] **Step 2: Update status labels for the new model**

The current `statusLabel` function references "Subscribe to unlock your account." Update the locked state description to reflect what they're missing (CRM features, not core pipeline):

```typescript
if (!profile.is_unlocked) {
  return {
    label: "Free",
    cls: "bg-gray-100 text-gray-600",
    description: "Upgrade to unlock contacts, interaction log, document tracker, and broker invites.",
  };
}
```

- [ ] **Step 3: Update pricing copy**

Find and update any "Subscribe to unlock" or "free plan limit" copy in the billing UI. Replace with "Upgrade to unlock CRM features" or similar.

Remove the "₱499/month · Cancel anytime · All Philippine payment methods accepted" footer note if it shows under a locked state — replace with a note about what's included in the free tier:

```tsx
{!localProfile.is_unlocked && (
  <p className="text-xs text-center text-gray-400 px-4">
    Free: unlimited pipeline · commission calculator · inventory<br />
    <span className="text-blue-500 font-medium">Upgrade for contacts · interaction log · document tracker</span>
  </p>
)}
```

- [ ] **Step 4: Test in browser**

Open `/dashboard/settings/billing` on a free account. Verify the new messaging appears and doesn't reference pipeline as locked.

- [ ] **Step 5: Commit**

```bash
git add src/components/billing/BillingView.tsx
git commit -m "feat: update billing page to reflect free tier includes unlimited pipeline"
```
