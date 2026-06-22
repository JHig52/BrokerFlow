# Polish Batch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add price comma-formatting in inventory inputs, redesign the landing page, remove Philippines-specific copy and the +63 phone prefix, and reframe the phone field in Settings.

**Architecture:** Pure utility function for price formatting; full rewrite of `page.tsx` with CSS keyframe animations added to `globals.css`; surgical edits to `AddInventoryModal.tsx` and `ProfileForm.tsx` for PH removal and phone reframe.

**Tech Stack:** Next.js 16, React 19, TypeScript, Tailwind CSS v4

## Global Constraints

- No new npm dependencies
- Currency symbol `₱` stays everywhere — do not touch it
- Respect `prefers-reduced-motion` for all animations (follow the existing pattern in `globals.css`)
- Mobile-first — all layouts work at 390px minimum width
- No comments added to code unless the WHY is non-obvious
- After each task: run `npm run build` from `brokerflow/` to verify no TypeScript errors before committing

---

## File Map

| File | Action | Responsibility |
|---|---|---|
| `src/lib/format.ts` | Create | `formatWithCommas` utility |
| `src/components/inventory/AddInventoryModal.tsx` | Modify | Use `formatWithCommas` on price inputs; remove PH developer datalist |
| `src/app/globals.css` | Modify | Add landing page animation keyframes and classes |
| `src/app/page.tsx` | Rewrite | Full marketing landing page |
| `src/components/settings/ProfileForm.tsx` | Modify | Phone field label, helper text, prefix removal, neutral placeholder |

---

## Task 1: Price Formatting Utility + Inventory Modal Updates

**Files:**
- Create: `src/lib/format.ts`
- Modify: `src/components/inventory/AddInventoryModal.tsx`

**Interfaces:**
- Produces: `formatWithCommas(raw: string): string` — consumed by Task 1 only (no other tasks depend on it)

- [ ] **Step 1: Create `src/lib/format.ts`**

```typescript
export function formatWithCommas(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
```

- [ ] **Step 2: Verify the function manually in the terminal**

Run:
```bash
node -e "
const f = (raw) => { const d = raw.replace(/\D/g,''); if(!d) return ''; return d.replace(/\B(?=(\d{3})+(?!\d))/g,','); };
console.log(f('4000000'));   // expect: 4,000,000
console.log(f('1234'));      // expect: 1,234
console.log(f(''));          // expect: (empty)
console.log(f('abc'));       // expect: (empty)
console.log(f('1,234,567')); // expect: 1,234,567 (strips commas first, then re-adds)
"
```
Expected output:
```
4,000,000
1,234
(blank line)
(blank line)
1,234,567
```

- [ ] **Step 3: Update `AddInventoryModal.tsx` — add import + remove PH developer list**

At the top of `AddInventoryModal.tsx`, add the import after the existing imports:
```typescript
import { formatWithCommas } from "@/lib/format";
```

Delete the entire `PH_DEVELOPERS` constant (lines 12–17):
```typescript
// DELETE THIS BLOCK:
const PH_DEVELOPERS = [
  "Ayala Land", "SM Development", "DMCI Homes", "Megaworld", "Robinsons Land",
  "Vista Land", "Rockwell Land", "Federal Land", "Shang Properties", "Arthaland",
  "Crown Asia", "Camella Homes", "Eton Properties", "8990 Holdings",
];
```

- [ ] **Step 4: Update the developer input — remove datalist**

Find the developer input block (around line 400–415). Remove `list="inv-devs"` from the input and delete the `<datalist>` element entirely.

Before:
```tsx
<input
  ref={firstInputRef}
  type="text"
  list="inv-devs"
  value={form.developer}
  onChange={(e) => set("developer", e.target.value)}
  placeholder="e.g. Ayala Land"
  className={inputCls}
/>
<datalist id="inv-devs">
  {PH_DEVELOPERS.map((d) => <option key={d} value={d} />)}
</datalist>
```

After:
```tsx
<input
  ref={firstInputRef}
  type="text"
  value={form.developer}
  onChange={(e) => set("developer", e.target.value)}
  placeholder="e.g. Developer name"
  className={inputCls}
/>
```

- [ ] **Step 5: Update the List Price `onChange` to use `formatWithCommas`**

Find the List Price input (around line 658–666). Replace its `onChange`:

Before:
```tsx
onChange={(e) => set("price", e.target.value.replace(/[^0-9.,]/g, ""))}
```

After:
```tsx
onChange={(e) => set("price", formatWithCommas(e.target.value))}
```

- [ ] **Step 6: Update the auto-computed price in the `useEffect` to format with commas**

Find the useEffect that auto-computes price from `price_per_sqm × area` (around line 150–162). Replace the `setForm` call:

Before:
```typescript
setForm((f) => ({ ...f, price: (ppsm * area).toFixed(0) }));
```

After:
```typescript
setForm((f) => ({ ...f, price: formatWithCommas((ppsm * area).toFixed(0)) }));
```

- [ ] **Step 7: Update all three `price_per_sqm` `onChange` handlers**

There are three instances of the `price_per_sqm` input (condo, lot, commercial lot sections). Each has:

Before:
```tsx
onChange={(e) => set("price_per_sqm", e.target.value.replace(/[^0-9.,]/g, ""))}
```

After (replace all three):
```tsx
onChange={(e) => set("price_per_sqm", formatWithCommas(e.target.value))}
```

Use find-and-replace to catch all three at once.

- [ ] **Step 8: Verify the submit payload still strips commas correctly**

In `handleSubmit`, confirm these lines already exist (no change needed — they already handle comma-stripping before parsing):
```typescript
payload.price = parseFloat(form.price.replace(/,/g, ""));
// ...
payload.price_per_sqm = parseFloat(form.price_per_sqm.replace(/,/g, ""));
```

- [ ] **Step 9: Build check**

```bash
cd /Users/jameshiguit/BrokerFlow/brokerflow && npm run build 2>&1 | tail -20
```
Expected: build completes with no TypeScript errors.

- [ ] **Step 10: Commit**

```bash
cd /Users/jameshiguit/BrokerFlow/brokerflow
git add src/lib/format.ts src/components/inventory/AddInventoryModal.tsx
git commit -m "feat: price comma-formatting in inventory inputs, remove PH developer datalist"
```

---

## Task 2: Landing Page Redesign

**Files:**
- Modify: `src/app/globals.css`
- Rewrite: `src/app/page.tsx`

**Interfaces:**
- Consumes: Nothing from other tasks
- Produces: Nothing consumed by other tasks

- [ ] **Step 1: Add landing page animation keyframes to `globals.css`**

Append this block to the end of `src/app/globals.css`, before the closing (it has no closing tag — just append at the end of the file):

```css
/* Landing page enter animations */
@keyframes lp-fade-in {
  from { opacity: 0; transform: translateY(-6px); }
  to   { opacity: 1; transform: translateY(0); }
}

@keyframes lp-slide-up {
  from { opacity: 0; transform: translateY(14px); }
  to   { opacity: 1; transform: translateY(0); }
}

.lp-fade-in {
  animation: lp-fade-in 0.35s var(--ease-out) both;
}

.lp-fade-in-delay {
  animation: lp-fade-in 0.35s 0.15s var(--ease-out) both;
}

.lp-slide-up {
  animation: lp-slide-up 0.4s var(--ease-out) both;
}
```

Also add the reduced-motion overrides inside the existing `@media (prefers-reduced-motion: reduce)` block, alongside the other overrides already there:

```css
  .lp-fade-in,
  .lp-fade-in-delay,
  .lp-slide-up {
    animation: none !important;
    opacity: 1 !important;
  }
```

- [ ] **Step 2: Rewrite `src/app/page.tsx`**

Replace the entire file with:

```tsx
import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-white dark:bg-gray-950 flex flex-col">

      {/* Hero */}
      <section className="flex flex-col items-center justify-center px-6 pt-28 pb-20 text-center">
        <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center mb-8 lp-fade-in">
          <span className="text-white font-bold text-lg">BF</span>
        </div>
        <h1 className="text-5xl sm:text-6xl font-extrabold text-gray-900 dark:text-white tracking-tight leading-tight lp-fade-in">
          Close deals.<br />
          <span className="text-blue-600">Not spreadsheets.</span>
        </h1>
        <p className="mt-5 text-lg text-gray-500 dark:text-gray-400 max-w-md lp-fade-in-delay">
          Pipeline and commission tool built for real estate agents.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3 lp-fade-in-delay">
          <Link
            href="/auth/otp"
            className="bg-blue-600 text-white px-7 py-3 rounded-xl font-semibold hover:bg-blue-700 transition-colors"
          >
            Get started free
          </Link>
          <Link
            href="/checkout"
            className="border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 px-7 py-3 rounded-xl font-semibold hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            View plans
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="px-6 py-16 max-w-5xl mx-auto w-full">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {(
            [
              { title: "Pipeline",    body: "See every deal at a glance. Know exactly what’s stale." },
              { title: "Commissions", body: "Calculate your take instantly. Export it for tax time." },
              { title: "Inventory",   body: "Track available units. Share listings in seconds." },
            ] as const
          ).map(({ title, body }) => (
            <div key={title} className="bg-gray-50 dark:bg-gray-900 rounded-2xl p-6 lp-slide-up">
              <p className="text-[11px] font-bold tracking-[0.12em] uppercase text-blue-600 mb-2">{title}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="px-6 py-16 border-t border-gray-100 dark:border-gray-800">
        <div className="max-w-sm mx-auto">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-8 text-center">How it works</h2>
          <div className="space-y-5">
            {(
              [
                { n: "1", label: "Add a deal" },
                { n: "2", label: "Track documents" },
                { n: "3", label: "Get paid" },
              ] as const
            ).map(({ n, label }) => (
              <div key={n} className="flex items-center gap-4">
                <span className="w-9 h-9 rounded-full bg-blue-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                  {n}
                </span>
                <span className="text-gray-700 dark:text-gray-300 font-medium text-sm">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <section className="px-6 py-16 bg-gray-50 dark:bg-gray-900 text-center mt-auto">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-5">Ready to get started?</h2>
        <Link
          href="/auth/otp"
          className="inline-block bg-blue-600 text-white px-8 py-3.5 rounded-xl font-semibold hover:bg-blue-700 transition-colors"
        >
          Create free account
        </Link>
        <p className="mt-8 text-xs text-gray-400 dark:text-gray-600">
          <Link href="/privacy" className="hover:text-gray-600 dark:hover:text-gray-400 transition-colors">
            Privacy Policy
          </Link>
          {" · "}
          <Link href="/terms" className="hover:text-gray-600 dark:hover:text-gray-400 transition-colors">
            Terms of Service
          </Link>
        </p>
      </section>
    </div>
  );
}
```

- [ ] **Step 3: Build check**

```bash
cd /Users/jameshiguit/BrokerFlow/brokerflow && npm run build 2>&1 | tail -20
```
Expected: no TypeScript errors.

- [ ] **Step 4: Commit**

```bash
cd /Users/jameshiguit/BrokerFlow/brokerflow
git add src/app/globals.css src/app/page.tsx
git commit -m "feat: landing page redesign — hero, features, how it works, footer CTA"
```

---

## Task 3: Phone Field Reframe + Remaining PH Reference Scan

**Files:**
- Modify: `src/components/settings/ProfileForm.tsx`

**Interfaces:**
- Consumes: Nothing from other tasks
- Produces: Nothing consumed by other tasks

- [ ] **Step 1: Scan for remaining PH references**

```bash
cd /Users/jameshiguit/BrokerFlow/brokerflow
grep -rn "Philippine\|🇵🇭\|\+63\|9XX\|Maria Santos" src/ --include="*.tsx" --include="*.ts" --include="*.css"
```

Review the output. The only files that should appear are `src/components/settings/ProfileForm.tsx` (handled in Step 2). If any other files appear, fix them before proceeding — remove "Philippine" from any copy, remove flag emoji/+63 hardcodes, and update any "Maria Santos" placeholder to "Jordan Smith".

- [ ] **Step 2: Rewrite the phone section of `ProfileForm.tsx`**

Replace the entire `{/* Phone */}` block (currently lines 79–100):

Before:
```tsx
{/* Phone */}
<div>
  <label htmlFor="profile-phone" className="block text-[10px] font-bold tracking-[0.12em] uppercase text-gray-400 mb-1">
    Mobile number
  </label>
  <div className="flex">
    <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-gray-200 bg-gray-100 text-gray-500 text-sm select-none shrink-0">
      🇵🇭 +63
    </span>
    <input
      id="profile-phone"
      type="tel"
      inputMode="numeric"
      autoComplete="tel"
      placeholder="9XX XXX XXXX"
      value={phone.replace(/^\+63/, "")}
      onChange={(e) => {
        const digits = e.target.value.replace(/\D/g, "").replace(/^0/, "").slice(0, 10);
        setPhone(digits ? `+63${digits}` : "");
      }}
      className="flex-1 min-w-0 rounded-r-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:bg-white transition-colors"
    />
  </div>
</div>
```

After:
```tsx
{/* Phone */}
<div>
  <label htmlFor="profile-phone" className="block text-[10px] font-bold tracking-[0.12em] uppercase text-gray-400 mb-1">
    Phone number
  </label>
  <input
    id="profile-phone"
    type="tel"
    autoComplete="tel"
    placeholder="e.g. +1 555 000 0000"
    value={phone}
    onChange={(e) => setPhone(e.target.value)}
    className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:bg-white transition-colors"
  />
  <p className="mt-1.5 text-xs text-gray-400">Used for account recovery and future notifications</p>
</div>
```

- [ ] **Step 3: Update the Full Name placeholder**

Find the full name input placeholder (around line 74):

Before:
```tsx
placeholder="e.g. Maria Santos"
```

After:
```tsx
placeholder="e.g. Jordan Smith"
```

- [ ] **Step 4: Build check**

```bash
cd /Users/jameshiguit/BrokerFlow/brokerflow && npm run build 2>&1 | tail -20
```
Expected: no TypeScript errors.

- [ ] **Step 5: Commit**

```bash
cd /Users/jameshiguit/BrokerFlow/brokerflow
git add src/components/settings/ProfileForm.tsx
git commit -m "feat: reframe phone field in Settings, remove PH prefix and placeholder"
```
