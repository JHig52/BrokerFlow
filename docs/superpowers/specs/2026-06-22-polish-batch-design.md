# Polish Batch — Design Spec
Date: 2026-06-22

## Overview

Four independent improvements: price input formatting, landing page redesign, internationalization (removing PH-specific copy), and phone field clarity in Settings.

---

## 1. Price Input Auto-Formatting

**What:** All price and price-per-sqm inputs in `AddInventoryModal` auto-insert commas as the user types.

**Scope:**
- `form.price` (List Price field)
- `form.price_per_sqm` (Price/sqm field, shown for condo, lot, commercial lot)
- Auto-computed price (derived from `price_per_sqm × area`) also renders formatted

**Implementation:**
- Add `formatWithCommas(value: string): string` utility in `src/lib/format.ts`
- On `onChange`: strip non-digits, apply comma formatting, write back to form state
- On submit: existing `.replace(/,/g, "")` before `parseFloat` handles parsing — no submit changes needed
- Inputs remain `type="text"` with `inputMode="numeric"`

**Behavior example:** User types `4000000` → field displays `4,000,000`

---

## 2. Landing Page Redesign

**What:** Replace the current minimal page (logo + 2 buttons) with a full marketing page.

**Sections (top to bottom):**

### Hero
- Large bold headline: e.g. "Close deals. Not spreadsheets."
- One-line subtext describing BrokerFlow
- Two CTAs: "Get started free" (blue, primary) + "View plans" (outlined, secondary)
- Headline words fade in on load — CSS keyframe animation, fast (under 400ms total)

### 3 Feature Blocks
- Horizontal row on desktop, stacked on mobile
- One block per core feature:
  - **Pipeline** — "See every deal at a glance. Know exactly what's stale."
  - **Commissions** — "Calculate your take instantly. Export it for tax time."
  - **Inventory** — "Track available units. Share listings in seconds."
- Each block slides up subtly on scroll (CSS `@keyframes` + `IntersectionObserver`)

### How It Works
- 3-step numbered flow: Add a deal → Track documents → Get paid
- No icons, no decoration — numbers and text only

### Footer CTA
- "Ready to get started?" with sign-up button
- Privacy Policy and Terms of Service links below

**Visual rules:**
- No gradients, no hero metrics, no emoji
- White background, dark text, blue accent on CTAs only
- Respect `prefers-reduced-motion` — all animations disabled when set
- Animation: CSS keyframes only, no Framer Motion

---

## 3. Internationalization (PH Copy Removal)

**What:** Remove all copy and UI elements that tie BrokerFlow to the Philippines. Currency symbol (₱) is unchanged.

**Changes:**

| Location | Before | After |
|---|---|---|
| Landing page tagline | "Pipeline and commission tool built for Philippine real estate agents." | "Pipeline and commission tool built for real estate agents." |
| Settings phone prefix | 🇵🇭 +63 prefix block | Removed entirely |
| Settings phone placeholder | `9XX XXX XXXX` | `e.g. +1 555 000 0000` |
| Full name placeholder | `e.g. Maria Santos` | `e.g. Jordan Smith` |
| Inventory developer datalist | Hardcoded PH developer list (Ayala Land, SMDC, DMCI, etc.) | Removed — free-text only |
| Any remaining "Philippine" text | Present | Removed |

**Out of scope:** ₱ currency symbol, centavo storage format, Supabase schema.

---

## 4. Phone Field in Settings

**What:** Reframe the mobile number field to feel purposeful rather than orphaned.

**Changes:**
- Label: "Mobile number" → "Phone number"
- Remove `🇵🇭 +63` prefix input (covered in section 3)
- Add helper text below field: "Used for account recovery and future notifications"
- Placeholder: `e.g. +1 555 000 0000`
- Field remains editable, saves to `profiles.phone` as before

**No backend changes.** The phone value format is now free-form — remove the existing frontend logic that strips `+63`, strips leading `0`, and limits to 10 digits. Accept whatever the user types.

---

## Files Affected

- `src/lib/format.ts` — new file, `formatWithCommas` utility
- `src/components/inventory/AddInventoryModal.tsx` — price input formatting
- `src/app/page.tsx` — full landing page rewrite
- `src/components/settings/ProfileForm.tsx` — phone field label, helper text, prefix removal
