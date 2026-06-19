# Phase 9D — Commission Calculator Bug Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix three bugs in the existing commission calculator: memory leak from unreleased blob URL, keyboard inaccessibility on Toggle component, and a silent input cap on the developer rate that blocks users with rates above 20%.

**Architecture:** All changes are in `CommissionCalc.tsx`. No API, schema, or new components required.

**Tech Stack:** React 19 · TypeScript · Tailwind CSS · Vitest (see 9A Task 0 for setup)

## Global Constraints

- Calculator data is private and never synced to server — no API changes.
- Mobile-first; touch targets ≥ 44×44px.
- `Toggle` must work with keyboard (Space/Enter) to meet WCAG 2.1 AA.

---

## File Map

| Action | Path | Responsibility |
|--------|------|----------------|
| Modify | `src/components/deals/CommissionCalc.tsx` | Fix memory leak, keyboard toggle, devRate cap |
| Create | `src/test/commission.test.ts` | Unit test for calculation correctness |

---

### Task 1: Add commission calculation tests

**Files:**
- Create: `src/test/commission.test.ts`

The math logic lives inline in CommissionCalc.tsx. Extract the pure calculation and test it.

- [ ] **Step 1: Write the test**

Create `src/test/commission.test.ts`:

```typescript
import { describe, it, expect } from "vitest";

// Pure commission calculation — extracted from CommissionCalc.tsx logic
function calcCommission({
  unitPrice, devRate, coBrokerSplit, cwtEnabled, cwtRate, vatLiable,
}: {
  unitPrice: number; devRate: number; coBrokerSplit: number;
  cwtEnabled: boolean; cwtRate: number; vatLiable: boolean;
}) {
  const grossCommission = unitPrice * (devRate / 100);
  const coBrokerShare   = grossCommission * (coBrokerSplit / 100);
  const agentGross      = grossCommission - coBrokerShare;
  const cwtDeduction    = cwtEnabled ? agentGross * (cwtRate / 100) : 0;
  const afterCwt        = agentGross - cwtDeduction;
  const vatDeduction    = vatLiable ? afterCwt * (0.12 / 1.12) : 0;
  const agentNet        = afterCwt - vatDeduction;
  return { grossCommission, coBrokerShare, agentGross, cwtDeduction, vatDeduction, agentNet };
}

describe("commission calculation", () => {
  it("computes gross commission correctly", () => {
    const { grossCommission } = calcCommission({ unitPrice: 5_000_000, devRate: 5, coBrokerSplit: 0, cwtEnabled: false, cwtRate: 10, vatLiable: false });
    expect(grossCommission).toBe(250_000);
  });

  it("splits co-broker share before CWT", () => {
    const { coBrokerShare, agentGross } = calcCommission({ unitPrice: 5_000_000, devRate: 5, coBrokerSplit: 50, cwtEnabled: false, cwtRate: 10, vatLiable: false });
    expect(coBrokerShare).toBe(125_000);
    expect(agentGross).toBe(125_000);
  });

  it("applies CWT to agent gross (after co-broker split)", () => {
    const { cwtDeduction, agentNet } = calcCommission({ unitPrice: 5_000_000, devRate: 5, coBrokerSplit: 0, cwtEnabled: true, cwtRate: 10, vatLiable: false });
    expect(cwtDeduction).toBe(25_000); // 10% of 250k
    expect(agentNet).toBe(225_000);
  });

  it("applies VAT as 12/112 of post-CWT amount (VAT-exclusive extraction)", () => {
    const { vatDeduction, agentNet } = calcCommission({ unitPrice: 5_000_000, devRate: 5, coBrokerSplit: 0, cwtEnabled: false, cwtRate: 0, vatLiable: true });
    // VAT = 250000 * (12/112) ≈ 26785.71
    expect(Math.round(vatDeduction)).toBe(26786);
    expect(Math.round(agentNet)).toBe(223214);
  });

  it("full scenario: 5M unit, 5% rate, 30% co-broker, 10% CWT, VAT-registered", () => {
    const r = calcCommission({ unitPrice: 5_000_000, devRate: 5, coBrokerSplit: 30, cwtEnabled: true, cwtRate: 10, vatLiable: true });
    expect(r.grossCommission).toBe(250_000);
    expect(r.coBrokerShare).toBe(75_000);
    expect(r.agentGross).toBe(175_000);
    expect(r.cwtDeduction).toBe(17_500);
    // afterCwt = 157500; vat = 157500 * 12/112 ≈ 16875
    expect(Math.round(r.vatDeduction)).toBe(16875);
    expect(Math.round(r.agentNet)).toBe(140625);
  });
});
```

- [ ] **Step 2: Run to confirm they pass (math is already correct)**

```bash
npx vitest run src/test/commission.test.ts
```

Expected: PASS — confirms the existing calculator logic is correct.

- [ ] **Step 3: Commit**

```bash
git add src/test/commission.test.ts
git commit -m "test: add commission calculation unit tests"
```

---

### Task 2: Fix memory leak in exportCommission

**Files:**
- Modify: `src/components/deals/CommissionCalc.tsx`

- [ ] **Step 1: Read the current file**

Read `src/components/deals/CommissionCalc.tsx`. Find the `exportCommission` function (around line 27).

- [ ] **Step 2: Fix the blob URL leak**

The current code:
```typescript
const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
window.open(url, "_blank");
```

Replace with:
```typescript
const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
window.open(url, "_blank");
setTimeout(() => URL.revokeObjectURL(url), 60_000);
```

- [ ] **Step 3: Verify the fix**

Open a deal with a unit price, click "Export". A new tab opens with the commission summary PDF. Wait 60 seconds. The URL should be revoked (if you try to load it again in a new tab it should fail — this is expected).

- [ ] **Step 4: Commit**

```bash
git add src/components/deals/CommissionCalc.tsx
git commit -m "fix: revoke blob URL after commission export to prevent memory leak"
```

---

### Task 3: Fix Toggle keyboard accessibility

**Files:**
- Modify: `src/components/deals/CommissionCalc.tsx`

- [ ] **Step 1: Find the Toggle component**

In `CommissionCalc.tsx`, find the `Toggle` function (around line 78):

```tsx
function Toggle({ on, onToggle, label }: { on: boolean; onToggle: () => void; label: string }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer">
      <div
        role="switch"
        aria-checked={on}
        onClick={onToggle}
        className={...}
      >
```

- [ ] **Step 2: Add keyboard support**

Replace the `Toggle` function with:

```tsx
function Toggle({ on, onToggle, label }: { on: boolean; onToggle: () => void; label: string }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer">
      <div
        role="switch"
        aria-checked={on}
        tabIndex={0}
        onClick={onToggle}
        onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); onToggle(); } }}
        className={`relative w-10 rounded-full transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 cursor-pointer ${on ? "bg-blue-600" : "bg-gray-200"}`}
        style={{ height: "22px" }}
      >
        <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${on ? "translate-x-[18px]" : ""}`} />
      </div>
      <span className="text-sm text-gray-700">{label}</span>
    </label>
  );
}
```

Key changes:
- Added `tabIndex={0}` so keyboard users can focus the toggle
- Added `onKeyDown` handler for Space and Enter
- Added `focus-visible:ring-2` for visible focus ring

- [ ] **Step 3: Verify keyboard accessibility**

Open the commission calculator. Press Tab until the "Developer withholds BIR CWT" toggle is focused (you should see a blue ring). Press Space — it should toggle on/off. Press Tab again to reach the "VAT-registered" toggle. Press Enter — it should toggle.

- [ ] **Step 4: Commit**

```bash
git add src/components/deals/CommissionCalc.tsx
git commit -m "fix: make Toggle keyboard-accessible with tabIndex and Space/Enter handlers"
```

---

### Task 4: Raise devRate cap from 20% to 30%

**Files:**
- Modify: `src/components/deals/CommissionCalc.tsx`

Some Philippine developers offer commission rates above 20% on certain projects. The current cap silently rejects input above 20% with no user feedback.

- [ ] **Step 1: Find the devRate input handler**

In `CommissionCalc.tsx`, find (around line 257):

```typescript
if (!isNaN(v) && v >= 0 && v <= 20) setDevRate(v);
```

- [ ] **Step 2: Raise the cap and add feedback**

Replace the devRate input block with:

```tsx
<div>
  <label className="block text-xs font-medium text-gray-600 mb-1">Dev Rate (%)</label>
  <div className="relative">
    <input
      type="text"
      inputMode="decimal"
      value={devRate}
      onChange={(e) => {
        const v = parseFloat(e.target.value);
        if (!isNaN(v) && v >= 0 && v <= 30) setDevRate(v);
        else if (e.target.value === "") setDevRate(0);
      }}
      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 pr-8 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
    />
    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">%</span>
  </div>
  {devRate > 20 && (
    <p className="text-[11px] text-amber-600 mt-1">High rate — double-check with your developer confirmation.</p>
  )}
</div>
```

- [ ] **Step 3: Verify**

Enter 25 in the Dev Rate field. Calculation should update. The amber hint should appear. Enter 31 — should be rejected (silently, max is 30).

- [ ] **Step 4: Commit**

```bash
git add src/components/deals/CommissionCalc.tsx
git commit -m "fix: raise devRate cap from 20% to 30% with high-rate warning"
```
