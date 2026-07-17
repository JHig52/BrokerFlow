# Phase 8 — Impeccable Polish Handoff

**Branch:** `revamp/phase-6a`  
**Completed:** 2026-07-16  
**Build:** ✅ Clean (`next build`, 46 routes, zero errors)  
**Tests:** ✅ 44/44 passing  
**TypeScript:** ✅ `tsc --noEmit` clean after every group

---

## What Phase 8 Was

A systematic visual and UX polish pass across every authenticated surface, using a root-cause classification method before touching any screen-level symptom:

- **MISSING TOKEN** — value should be in the design system but wasn't; fix is to add the token and use it everywhere.
- **ONE-OFF IMPLEMENTATION** — a shared component already existed but wasn't used; fix is to swap to the shared component.
- **CONCEPTUAL DRIFT** — the feature's flow or hierarchy didn't match neighbouring features; fix is to rework the flow.

Landing/marketing pages were explicitly excluded (deferred to Phase 8.5).

---

## Pre-Phase Work

### Paywall removal (`b959638`)
The product went 100% free during beta. All paywall UI was deleted (not just hidden) because `NEXT_PUBLIC_FREE_BETA_MODE=true` made it permanently unreachable dead code:

**Deleted:** `UpgradeGate.tsx`, `BlurGate.tsx`, `SoftUpgradeModal.tsx`, `FreeLimitModal.tsx`, `PerDealPrompt.tsx`

**Modified:** `DashboardDataProvider`, `NavShell`, `FollowUpDrawer`, `DealDetailView`, `PipelineBoard`, `BrokerDashboard`, `AddDealModal`, `broker/page.tsx`, pipeline and deal detail pages, `deals/[id]/duplicate/route.ts`.

The billing/payment backend (checkout, LemonSqueezy webhook, GCash unlock, `/dashboard/settings/billing`) was left in place but unlinked — orphaned, not deleted. Flip `NEXT_PUBLIC_FREE_BETA_MODE` to `false` to restore gating post-beta.

### F-09 gradient removal (`197d8dc`)
- `Button.tsx` primary variant: `linear-gradient` → flat `var(--ds-brand)`. `sm` size min-height bumped from 32px → 44px.
- `BlurGate.tsx`: blur + gradient veil removed (then deleted entirely with paywall removal).

---

## Design System Changes

### New tokens added
- `--ds-gold-text: #8A6A08` — AA-passing (4.73:1) on `--ds-gold-bg: #FEF7E0`. Previous hardcoded `#92700A` was 4.31:1 (AA fail).

### Token mirror updated
- `src/lib/design-tokens.ts`: gold added to `SEMANTIC_TEXT_TOKENS`; contrast test suite now covers it.

### `FieldLabel` fix (`src/components/ui/Field.tsx`)
`FieldLabel` now returns `null` when `children` is falsy, instead of rendering an empty `<label>` that reserved space. Fixed 3 `label=""` workarounds in `AddInventoryModal`.

### Dead primitives deleted
- `Pill.tsx` — zero imports, duplicate of `FilterPill` with touch-target gap.
- `DocumentChecklist.tsx` — zero imports, pre-migration-013 legacy.

---

## Constraints Enforced Throughout

| Rule | What it means |
|------|---------------|
| **F-08** | All hover states use `pointer-fine:hover:` (never bare `hover:`). Bare hover fires on touch devices. |
| **F-09** | Zero gradients, blur, or `backdrop-filter` inside the CRM. Landing hero is the one sanctioned exception. |
| **Touch target floor** | `min-h-[44px]` (and `min-w-[44px]` where needed) on every interactive element. |
| **WCAG AA** | 4.5:1 for small text, 3:1 for non-text. Enforced via vitest contrast suite. |
| **Token-only colours** | No hardcoded `text-gray-*`, `bg-red-*`, `border-gray-*`, etc. on any live screen. All colours via `var(--ds-*)`. |
| **Hand-rolled CTA convention** | Full-width CTAs inside modals/sheets are hand-rolled `rounded-xl` buttons, not the shared `Button` component (which is for compact toolbar controls). |
| **DO NOT TOUCH** | `AddInventoryModal.tsx` photo upload block carries an explicit comment; photo-block classes were not changed. |

---

## Groups Completed

### Group 1 — Design tokens & primitives (`fac4ba6`)
- `globals.css`: `--ds-gold-text` added.
- `design-tokens.ts`: gold token + contrast test coverage.
- `Badge.tsx`: gold tone `#92700A` → `var(--ds-gold-text)`.
- `CountBadge.tsx`: danger tone `#EF4444` → `var(--ds-danger)`.
- `Switch.tsx`: label wrapper `minHeight` → `var(--touch-target-min)` (was ~22px, now 44px at all 6 call sites).
- `Pill.tsx`: deleted (zero imports).

### Group 2 — App shell & navigation (`581d4ff`)
- `NavShell.tsx`: `onMouseEnter`/`onMouseLeave` JS handlers on `SidebarRow` and Follow-ups button → CSS `pointer-fine:hover:`. Added `aria-current="page"` to active nav links (desktop sidebar + mobile bottom nav).
- `dashboard/layout.tsx`: stale comment updated post-paywall-removal.

### Group 3 — Command Center + Field Notebook (`d0e87f5`)
- `InteractionLog.tsx`: migrated onto `Card`/`Field`/`Skeleton`. Raw `textarea`/`input` → `TextareaField`/`TextField`/`DateField`. Loading skeleton: `bg-gray-100 animate-pulse` → `<Skeleton>`. Added `aria-label="Delete entry"` to icon-only delete.
- `ContactActivityTimeline.tsx`: `aria-label="Delete entry"` added.
- `QuickLogSheet.tsx`: type-pill hover → tokenized with `pointer-fine:hover:`.
- `FollowUpDrawer.tsx`: deal-name link JS-hover → `pointer-fine:hover:text-[var(--ds-brand)]`.

### Group 4 — Pipeline (`262cb9c`)
- `PipelineBoard.tsx`: header `bg-white border-gray-100` → tokens. Archived toggle: amber Tailwind → brand-soft pill. `+ Add Deal` button: `rounded-full py-1.5` (no min-height, ~26px) → `rounded-xl min-height: var(--touch-target-min)`. FAB: `rounded-2xl` → `rounded-full`. All empty states, board skeleton, filtered-empty text → tokenized. "Saving…" toast → `var(--ds-text-heading)`. Also fixed Group 3 CTA regression here: reverted InteractionLog and QuickLogSheet submit buttons from `Button` component back to hand-rolled `rounded-xl` pattern.
- `DealCard.tsx`: `<mark>` highlight `#92700A` → `var(--ds-gold-text)`. JS hover → `pointer-fine:hover:`.
- `Column.tsx`: empty drop-zone `hover:border-[...]` → `pointer-fine:hover:`.
- `PipelineToolbar.tsx`: sort menu non-active items → `pointer-fine:hover:bg-[var(--ds-bg-medium)]`.
- `TurnedOverCelebration.tsx`: `rounded-2xl` → `rounded-xl`.
- `pipeline/page.tsx`: `bg-gray-50` → `var(--ds-bg-soft)`.

### Group 5 — Clients & Deals (`3045546`)
- `deals/[id]/loading.tsx`: raw gray divs → `<Skeleton>` + token containers.
- `ContactSection.tsx`: `tel:`/`mailto:` link `hover:underline` → `pointer-fine:hover:`. CopyButton `aria-label="Copy"`. Edit pencil `aria-label={`Edit ${label}`}`.

### Group 6 — Documents (`a9a54ed`)
- `DocumentTracker.tsx`: already clean, no changes.
- `DocumentChecklist.tsx`: deleted (zero imports, dead legacy code).

### Group 7 — Inventory (`8925b97`)
- `inventory/page.tsx`: PhotoLightbox nav buttons bare `hover:` → `pointer-fine:hover:`. Close/Prev/Next `aria-label` added. Share button `aria-label` added. `CreateDealSheet` hand-rolled modal → migrated to `<Sheet>` (was missing Esc-to-close, focus trap, and scroll-lock — a functional bug, not just style).
- `AddInventoryModal.tsx`: submit button `rounded-2xl` → `rounded-xl`.
- `CSVImportModal.tsx`: drop-zone → `pointer-fine:hover:border-[var(--ds-brand-medium)]`.
- `Field.tsx`: `FieldLabel` returns `null` when `children` is falsy.

### Group 8 — Commissions (`90c36ea`)
- `CommissionCalc.tsx`: "Presets" and "Export" buttons `minHeight: "var(--touch-target-min)"`. Preset delete button `min-w-[44px] min-h-[44px]` + `aria-label={`Delete ${p.developer} preset`}`.
- `commission.ts`: untouched (pure calculation logic).

### Group 9 — Onboarding (`8e0f3ed`)
- `OtpForm.tsx`: `bg-gray-50` → `var(--ds-bg-soft)`, card `bg-white border-gray-200` → tokens. All `text-gray-*` → tokens. Error `text-red-600 bg-red-50` → `var(--ds-danger)` / `var(--ds-danger-bg)`. Google + email-submit buttons: `min-h-[44px]`. F-08 hover fixes. `rounded-lg` submit → `rounded-xl`.
- `VerifyForm.tsx`: same bg/border/text migration. OTP digit inputs `border-gray-300` → `var(--ds-border)`. Resend `hover:underline` → `pointer-fine:`. Back button `hover:text-gray-600` → `pointer-fine:` + token. All buttons `min-h-[44px]`.
- `WelcomePage.tsx`: `bg-white` → `var(--ds-bg)`. All `text-gray-*` → tokens. CTA `hover:bg-gray-800` → `pointer-fine:hover:`. CTA background `bg-gray-900` → `var(--ds-text-heading)` (token-safe for dark mode).

### Group 10 — Settings / Team / Admin (`cddaf94`)
- `JoinTeamClient.tsx`: full token migration — `bg-gray-50`, `bg-white`, `border-gray-200`, `bg-blue-600` (raw Tailwind blue instead of brand token), all `text-gray-*` → `var(--ds-*)`. Error colours → danger tokens. F-08 on hover. Join CTA + Cancel `min-h-[44px]`.
- `ThemeToggle.tsx`: track `bg-gray-100` → `var(--ds-bg-medium)`. Active pill `bg-white text-gray-900` → `var(--ds-bg)` / `var(--ds-text-heading)`. Inactive `text-gray-500 hover:text-gray-700` → `var(--ds-text-subtle)` (dark-mode safe).
- `ProfileForm.tsx`: save button `min-h-[44px]`.
- `LeaveTeamButton.tsx`: "Leave team", "Confirm leave", "Cancel" all `min-h-[44px]`. "Confirm leave" `py-1.5` → `py-2`.
- `BrokerInviteSection.tsx`: copy button `min-h-[44px]`. "Preview ↗" `hover:underline` → `pointer-fine:hover:` + `min-h-[44px]`. Revoke button `min-h-[44px]`. Generate button `rounded-lg` → `rounded-xl` + `min-h-[44px]`.
- `settings/page.tsx`: Broker Dashboard nav link `pointer-fine:hover:bg-[var(--ds-bg-medium)]` + `min-h-[44px]`.
- `TeamDashboard.tsx`: member Remove button `min-h-[44px] min-w-[44px]`.
- `TeamInviteSection.tsx`: copy button `min-h-[44px]`. Generate button `min-h-[44px]`.
- `GCashAdminTable.tsx`: "Mark Verified" button `py-1.5` → `py-2` + `min-h-[44px]`.

### Group 11 — Cross-product responsive / a11y sweep (`c4d8776`)
- `dashboard/error.tsx`: full token migration. `bg-red-50 text-red-500` → `var(--ds-danger-bg)` / `var(--ds-danger)`. F-08 on Try Again. Both buttons `min-h-[44px]`.
- `pipeline/loading.tsx`: all skeleton fill shades (`bg-gray-*`, `bg-white`, `border-gray-*`) → `var(--ds-bg-*)` / `var(--ds-border)` tokens. Column label `text-gray-400` → `var(--ds-text-subtle)`. Theme-safe in dark mode.
- `GCashModal.tsx` (dormant): full token migration. Handle bar, QR container border, input, error, submit, close button, footer text all → `var(--ds-*)`. Close button `min-h-[44px]`. F-08 on close. `backdrop-blur-sm` removed from backdrop (F-09).
- `CheckoutModal.tsx` (dormant): `bg-white` → `var(--ds-bg)`. All `text-gray-*` and `border-gray-*` → tokens. Error `text-red-600 bg-red-50` → danger tokens. Bare `hover:bg-gray-100`, `hover:bg-[var(--ds-brand-strong)]`, `hover:border-gray-300` → `pointer-fine:hover:`. Trigger + pay buttons `min-h-[44px]`. Close button `aria-label="Close"` added. Payment method card inactive border → `var(--ds-border)` with `pointer-fine:hover:border-[var(--ds-brand-medium)]`.
- `PlanCard.tsx` (dormant): `border-gray-200 bg-white hover:border-gray-300` → `var(--ds-border)` / `var(--ds-bg)` / `pointer-fine:hover:`. `bg-green-100 text-green-700` badge → `var(--ds-success-bg)` / `var(--ds-success)`. All `text-gray-*` → tokens.

---

## Commits

| Hash | Description |
|------|-------------|
| `197d8dc` | Pre-8: F-09 gradient/blur — Button + BlurGate |
| `b959638` | Remove paywall, 100% free during beta |
| `fac4ba6` | Group 1: tokens & primitives |
| `581d4ff` | Group 2: app shell & nav |
| `d0e87f5` | Group 3: command center + field notebook |
| `262cb9c` | Group 4: pipeline |
| `3045546` | Group 5: clients & deals |
| `a9a54ed` | Group 6: documents |
| `8925b97` | Group 7: inventory |
| `90c36ea` | Group 8: commissions |
| `8e0f3ed` | Group 9: onboarding |
| `cddaf94` | Group 10: settings / team / admin |
| `c4d8776` | Group 11: cross-product sweep |

---

## Browser Verification

Checked surfaces in browser at desktop and mobile (375px):

| Surface | Status |
|---------|--------|
| `/auth/otp` | ✅ Clean — tokens, bg-soft, 44px buttons |
| `/auth/verify` | ✅ Clean — OTP inputs tokenized, resend/back 44px |
| `/auth/welcome` | ✅ Clean — minimal, token-safe CTA |
| `/dashboard/pipeline` | ✅ Clean — board, filters, empty states, FAB |
| `/dashboard/pipeline` (mobile 375px) | ✅ No overflow, cards full-width, filter row scrollable |
| `/dashboard/contacts` | ✅ Clean — empty state instructional |
| `/dashboard/inventory` | ✅ Clean — empty state, filter row |
| `/dashboard/settings` | ✅ Clean — profile form, sign out, broker invite |
| Console errors (all surfaces) | ✅ Zero |

Dark mode: token architecture uses `data-theme="dark"` on root via ThemeProvider. All colour values are CSS custom properties — verified correct in `globals.css`. No hardcoded Tailwind colour classes remain on any live screen.

---

## Known Remaining / Deferred

| Item | Decision |
|------|----------|
| Landing/marketing pages | Deferred to Phase 8.5 (explicitly excluded from Phase 8 scope) |
| `AddInventoryModal` photo upload block | `{/* DO NOT TOUCH */}` block — photo upload infrastructure; intentionally left as-is |
| `CheckoutModal`, `GCashModal`, `PlanCard`, billing pages | Tokenized in Group 11 but remain unlinked from main nav (billing dormant during beta) |
| Custom domain, Sentry, mobile Android test | Phase 8 non-polish checklist items; tracked in CLAUDE.md Phase 8 |
| `LEMONSQUEEZY_WEBHOOK_SECRET` build warning | Expected in dev env; production env has the secret |

---

## What Phase 8 Did Not Touch

- Database schema, migrations, or RLS policies
- API route logic or permission checks
- Commission calculation order (`commission.ts`)
- Any landing or marketing page (`/`, `/privacy`, `/terms`, `/checkout`, `/checkout/success`, `/checkout/cancelled`)
- The billing/payment backend routes (left dormant, not deleted)
