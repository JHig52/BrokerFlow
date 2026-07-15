# Phase 6A — Structural Backbone Handoff (Fable → Sonnet)

**Date:** 2026-07-15
**Author:** Claude (Fable 5), executing `docs/superpowers/plans/2026-07-15-complete-experience-revamp.md`
**Branch:** `revamp/phase-6a` (branched from `main` @ `d61a1a4`)
**Scope executed:** Slices 1–3 in full (minus the Task 3.4 color sweep) + a minimal Slice 4 cut. Phase 6A deliberately stops here — one coherent structural milestone. **Phase 6B (Slices 4 completion through 11) has not begun.**

---

## 1. Architecture established

1. **Token contract (Slice 1).** `src/app/globals.css` is the runtime source of truth for all design tokens, now carrying the Phase 4 corrections: rem type scale with 10px eyebrow floor (F-11), semantic *text*-role tokens that pass WCAG AA on their tinted backgrounds (F-03), stage tokens renamed to match `StageId` with re-derived ≥3:1 hues (F-04), and the `--ds-field-*` form system (F-05). `src/lib/design-tokens.ts` is a **TS mirror** of the color values whose sole job is to make the AA thresholds executable: `src/lib/__tests__/contrast.test.ts` fails CI if a value drifts. **If you change a color in globals.css, change the mirror — the test is the drift alarm.**
2. **Theming contract (F-02).** The product is light-only. `ThemeProvider` keeps its export surface but pins resolution to `"light"`, never applies `.dark`, and migrates away stored `dark`/`system` preferences on mount. `ThemeToggle.tsx` exists but must stay unrendered. The `.dark { … }` block in globals.css is inert — leave it.
3. **Shared component vocabulary (Slice 2).** The closed extraction set (F-12) lives in `src/components/ui/`. Screens are migrated by swapping ad hoc Tailwind strings for these primitives — never by re-hand-rolling the patterns.
4. **Responsive shell (Slice 3).** `NavShell.tsx` is the single navigation component: 224px sidebar ≥`lg`, bottom tab bar <`lg`, both driven by `navItems.ts` (canonical order) and `useActiveNav()` (single matcher, unit-tested). `SideNav.tsx` and `BottomNav.tsx` are **deleted**. `dashboard/layout.tsx` mounts `NavShell`, `ToastProvider`, `DashboardDataProvider`, `BetaBadge`, `FAB` once.
5. **Command Center ↔ Field Notebook relationship (Slice 4 cut).** "Command Center" (the FollowUpDrawer) is mounted **once at the shell**, opened from either nav surface, and rendered through the shared `Sheet` (bottom sheet <`lg`, centered dialog ≥`lg`). "Field Notebook" (Contacts) is a **screen inside the shell** that consumes the primitives; its list rows deep-link into deals, and the drawer's rows deep-link into the same deal detail. Neither surface owns nav state — the shell does.
6. **The vertical slice.** Contacts list (`src/app/dashboard/contacts/page.tsx` + `loading.tsx`) is the reference implementation: PageHeader + SearchInput (debounce stays in the page) + interactive Card rows + labelled StageDot + Skeleton loading + verbatim empty/error copy. **Migrate every remaining screen the way this file does it.**

## 2. Patterns Sonnet must follow

- **Tokens only.** No raw hex, no `gray-*`/`violet-*`/`amber-*` Tailwind color utilities in migrated code. Use `var(--ds-*)` / `var(--stage-<id>)`. Text on tinted backgrounds uses the `-text` semantic tokens, never the base hue.
- **Breakpoint rule (F-08).** *Layout* switches at `lg` (1024px) only. *Affordance visibility* (hover-reveals) switches on `(hover:hover) and (pointer:fine)` — Tailwind `pointer-fine:` variant (v4.3 supports it) — never on `md`.
- **Stage colors** render only through `StageDot` (or `stageVar()`/`stageDotColor()`), always paired with a label or count. Never a bare dot, never a repurposed stage hue.
- **Modals/drawers** reparent onto `Sheet` — do not hand-roll `modal-backdrop`/`modal-sheet` markup again. Sheet is `z-50` on purpose (shell mounts before the FAB in the DOM).
- **Optimistic-write failures (F-06):** revert local state, then `useToast().toast({ variant: "error", message, action: { label: "Retry", onClick } })`. `ToastProvider` is already mounted in the dashboard layout.
- **Forms** use the `Field` primitives. They are presentation-only: money fields get `prefix="₱"` and `inputMode`, but **PHP↔centavos conversion stays in screen code / `validate.ts`**. Never put arithmetic in a Field.
- **Preserve-exactly discipline.** Every migration diff must keep: rendered field sets (Phase 3 §11.7), permission gates (`isOwner`/`isMember`/`isInTeam`/`isFree`/`ADMIN_EMAILS`/`brokerLinkCount>0`), endpoints and query params, microcopy verbatim, centavos money, 44px touch targets, `dynamic(ssr:false)` on heavy modals.
- **TDD where there is logic.** Pure logic (matchers, reducers, exhaustive maps, calculators) gets a failing Vitest test first (`npm test`). Presentational components are verified in the browser at 390/375px and 1280px.
- **Per-slice commits.** One commit per plan slice/task boundary, `tsc --noEmit` clean before each.

## 3. Components and interfaces created

All under `src/components/ui/` unless noted:

| Component | Interface (stable — do not change without reopening Phase 6A) |
|---|---|
| `PageHeader` | `{ eyebrow?="BrokerFlow", title, action?, children?, sticky?=true }` |
| `Card` | `{ as?, interactive?, padding?: "sm"\|"md"\|"none", radius?: "base"\|"lg", className?, style?, ...rest }` — polymorphic (`as={Link}` works) |
| `FilterPill` | `{ active, onClick, children, count? }` — active = brand-soft bg + brand text/border |
| `Field.tsx` | `TextField { label, value, onChange(v), error?, disabled?, inputMode?, prefix?, placeholder?, type? }`, `SelectField { …, options }`, `TextareaField { …, maxLength?, rows? }`, `DateField { value: ISO }`, plus `FieldLabel`/`FieldError` |
| `Toast.tsx` / `ToastProvider.tsx` | `useToast(): { toast({ message, variant?, action?, duration? }) }`; pure `toastReducer` + `TOAST_STACK_LIMIT=3` |
| `StageDot` | `{ stage: StageId, label?=true, labelText?, size?=8 }`; also exports `stageDotColor(stage)` |
| `Sheet` | `{ open, onClose, title?, children, size?: "md"\|"lg" }` — focus trap, Esc, scrim, body scroll lock |
| `Skeleton` | `{ height?, radius?, className? }` |
| `TabBar` | `{ tabs: {id,label}[], active, onChange }` — controlled, never owns the tab set |
| `SearchInput` | `{ value, onChange, placeholder?, ariaLabel? }` — debounce lives in the caller |
| `CountBadge` | `{ count, tone?="danger", max?=99 }` — renders null at count ≤ 0 |
| `src/components/layout/navItems.ts` | `NavKey`, `NAV_ITEMS`, `matchNav(pathname)`, `bellIcon`, icon fns |
| `src/components/layout/useActiveNav.ts` | `useActiveNav(): NavKey \| null` |
| `src/components/layout/NavShell.tsx` | no props; reads `useDashboardData()` |
| `src/lib/color.ts` | `contrastRatio(a,b)`, `relativeLuminance(hex)` |
| `src/lib/design-tokens.ts` | `SEMANTIC_TEXT_TOKENS`, `STAGE_TOKENS`, `DS_TEXT_SUBTLE`, `stageVar(stage)` |

**Not created (existing, untouched):** `Button`, `Badge`, `Pill`, `ProgressBar`, `Switch`, `Icon`, `Icons`, `UpgradeGate`, `BlurGate`, `SoftUpgradeModal` — Task 2.5 token alignment was deferred as repetitive styling.

## 4. Changed files and commits

Commits on `revamp/phase-6a`, in order:

1. `f9b1055` — `chore: baseline pre-existing uncommitted work before Phase 6A`. **Note:** the working tree contained uncommitted prior work (auth welcome flow, BetaBadge, security-hardening migrations, ui primitives, the phase docs). It was committed as-is so Phase 6A diffs are clean. Not Phase 6A work; do not review it as such.
2. `139eb1a` — `feat(tokens)` — Slice 1: `globals.css`, `ThemeProvider.tsx`, `vitest.config.ts`, `package.json` (test script), `src/lib/{color,design-tokens}.ts`, `src/lib/__tests__/contrast.test.ts`, phase-2/3 doc link fixes.
3. `3811798` — `feat(ui)` — Slice 2: the 11 primitives above + `__tests__/{Toast,StageDot}.test.ts` + Sheet desktop-dialog CSS in `globals.css`.
4. `c5b6b3b` — `feat(shell)` — Slice 3: `NavShell.tsx`, `navItems.ts`, `useActiveNav.ts` (+test), `dashboard/layout.tsx`, `FAB.tsx`; **deleted** `SideNav.tsx`, `BottomNav.tsx`.
5. `ab8ace5` — `feat(reskin)` — Slice 4 cut: `FollowUpDrawer.tsx` (onto Sheet), `contacts/page.tsx`, `contacts/loading.tsx`, Sheet z-50 fix.

## 5. Tests and browser checks completed

- `npx tsc --noEmit` — clean (run before every commit).
- `npx vitest run` — **40 tests green**: contrast/AA assertions (17), Toast queue reducer (6), StageDot exhaustive map (3), matchNav route matcher (14).
- Browser (dev server, DEV_USER_ID bypass):
  - **375×812:** Contacts renders on the primitives (header/search/empty Card); bottom bar shows 6 items (5 nav + bell with red badge); FAB flat navy; drawer opens as a bottom sheet with urgency cards + Log/Snooze ≥44px; Esc closes and scroll unlocks; FAB sits under the scrim (z-fix verified).
  - **1280×800:** 224px sidebar, canonical order + bell button with badge; the same drawer renders as a centered dialog; Pipeline board renders with deals; no bottom bar/FAB.
  - **800px (tablet band):** mobile shell + visible FAB + no sidebar — the F-08 dead zone is closed.
  - **Theme pin:** with OS dark emulation and `brokerflow_theme=dark` pre-seeded, the app renders fully light, `.dark` never applied, stored key removed on load.

## 6. Plan tasks completed

- **Slice 1:** 1.1 ✓, 1.2 ✓, 1.3 ✓, 1.4 ✓
- **Slice 2:** 2.1 ✓, 2.2 ✓, 2.3 ✓, 2.4 ✓ — **2.5 deferred** (existing-primitive token alignment = repetitive styling, out of 6A scope). Kitchen-sink route skipped; primitives verified via unit tests + the live vertical slice instead.
- **Slice 3:** 3.1 ✓, 3.2 ✓, 3.3 ✓ — **3.4 deferred** (hardcoded-color sweep = repetitive).
- **Slice 4:** 4.1 partially done (drawer onto Sheet; **QuickLogSheet not yet on `Field`**), 4.2 ✓ (Contacts list + loading). 4.3, 4.4 not started.

## 7. First incomplete task

**Task 2.5 — align existing primitives (`Button`/`Badge`/`Pill`/…) to tokens**, then **Task 3.4 — the hardcoded-color sweep**, then **finish Task 4.1 (QuickLogSheet onto `Field`) and Task 4.3 (Contact detail + InteractionLog)**. From there the plan proceeds in order (4.4 → Slice 5 …).

## 8. Known risks and blockers

- **Stage-token aliases are live.** `globals.css` still carries `--stage-site-visit-1`-style aliases; `types/deals.ts` `STAGES.color` still holds old Tailwind classes used by `Column`/`DealCard`. Slice 5.1 repoints them and **removes the aliases** — until then, board column dots show the old palette. Don't remove the aliases early.
- **Baseline commit `f9b1055` contains unreviewed prior work** (modified auth flow, checkout, billing, subscription lib; new migrations 019/020). It typechecks, but it was never reviewed or verified in this session. Anything in Slice 8 (billing/settings) sits on top of it — re-read those files before editing; do not assume they match Phase 3 §11's line numbers.
- **Pre-existing middleware defect (plan Global Caution):** `next.config.ts` claims CSP runs in `proxy.ts`, but Next.js only loads `middleware.ts` — the CSP/nonce middleware is not running. Surface in Slice 11 (Task 11.3); do **not** silently rename.
- **`npm run build` was not run** in 6A (Slice 11 gate). `tsc` + dev server are green; a production build may still surface issues.
- **Toast is mounted but unused** — no screen calls `useToast()` yet. First real wiring is Slice 5.4/7.x; the F-06 pattern is only proven at the unit level so far.
- **Console-history noise:** the dev-session console retained parse-error entries from a mid-session bad edit (fixed in `ab8ace5`). If you see `Sheet.tsx:91 Expected ','` in an old log, it is stale.
- `npm audit` reports vulnerabilities (pre-existing; vitest install did not resolve them). Out of scope here.

## 9. Decisions that must not be reopened

1. **F-01:** Follow-ups is a drawer trigger on both breakpoints, never a route; mobile keeps the bell as a 6th tab; canonical nav order Pipeline · Contacts · Inventory · Team · Settings.
2. **F-02:** Light-only. ThemeProvider pinned; ThemeToggle unrendered; `.dark` tokens inert.
3. **F-03/F-04 values:** the semantic `-text` hex values and the 8 stage hex values are contrast-tested constants. Changing any means updating `design-tokens.ts` + re-passing the test — not eyeballing.
4. **F-08:** layout at `lg`; affordances on pointer/hover media queries. No `md` splits.
5. **F-09:** no gradients inside the CRM; FAB is flat `--ds-brand`.
6. **F-11:** type tokens in rem; eyebrow ≥10px.
7. **Component interfaces in §3** are the contract; extend with optional props if needed, never break.
8. **Sheet is z-50, mounted at the shell.** Modal-ish things go through it.
9. **The closed extraction set (F-12)** is closed: don't invent new primitives without reopening the plan.
10. **Money is integer centavos end-to-end;** Fields are presentation-only. Non-negotiable.

---

*Phase 6A ends here. Do not proceed into Phase 6B without owner instruction.*
