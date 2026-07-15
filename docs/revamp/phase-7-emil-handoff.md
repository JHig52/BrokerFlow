# Phase 7 — Emil Design-Eng Handoff (Interaction & Component-Behavior Refinement)

**Date:** 2026-07-16
**Author:** Claude (Sonnet 5), guided by `anthropic-skills:emil-design-eng`
**Branch:** `revamp/phase-6a` (still the working branch — no new branch was cut for Phase 7)
**Scope executed:** all six priority workflow groups, each reproduced, refined, verified, and committed separately, in order: Command Center → Field Notebook → Pipeline → Documents & Commissions → Forms & Overlays → Authenticated Navigation.

This handoff assumes the reader has the Phase 6A (`phase-6a-fable-handoff.md`) and Phase 6B (`phase-6b-sonnet-handoff.md`) handoffs as background — the token system, primitive set, and structural decisions established there are the contract this phase built on top of, not reopened.

---

## 1. Readiness gate (confirmed before starting)

- `tsc --noEmit` clean, `npx vitest run` green (43/43) on the branch as found.
- Command Center and Pipeline both exercised live in the browser before any code changes — both worked.
- **One non-blocking gap found and carried forward, not fixed in this phase** (out of scope for an emil-design-eng-only interaction pass): Phase 6B's plan document shows Task 11.2 (the five mandated global audits — dropped fields, permission-gate toggling, money-representation grep, DB-assumption check, Next.js config check) and Task 11.3 (the middleware memo) were never actually executed, even though 11.4 (typecheck/build/review/ship) is checked off. Nothing in the app is broken because of this; it's a documentation/audit gap. Still open — see §8.

## 2. Interaction groups refined

1. **Command Center** (FollowUpDrawer) — completing/snoozing/opening a priority, removal + list reflow, empty/cleared states, optimistic feedback + rollback.
2. **Field Notebook** (Contacts, deal-detail Activity tab) — logging interactions, next-action display, delete failure feedback.
3. **Pipeline** — drag/stage-change (reviewed, already correct), filter transitions.
4. **Documents & Commissions** — missing-document filtering, progress-bar easing, commission-input feedback, PDF-export feedback.
5. **Forms & Overlays** — modal/sheet shell consistency, stacked-dialog keyboard dismissal, popover polish, double-submission guards.
6. **Authenticated Navigation** — Back-button behavior (active-nav state, FAB rules, and mobile bottom-tab bar were reviewed and found already correct).

## 3. Shared components changed

| Component | What changed |
|---|---|
| `src/components/layout/FollowUpDrawer.tsx` | Snooze/Log only remove a priority after the request is confirmed (was removing unconditionally, even on failure); added the `.collapsible-row` fold-away transition; empty state now fades in. |
| `src/components/ui/Sheet.tsx` | Added a module-level open-sheet stack: Escape now closes only the topmost sheet in a stacked scenario, and body-scroll only unlocks once the whole stack is empty. |
| `src/components/pipeline/QuickLogSheet.tsx` | Migrated off a hand-rolled modal shell onto `<Sheet>` — gained focus trap, Esc, scroll lock, focus restoration for free. Added a double-submit guard. |
| `src/components/ui/SoftUpgradeModal.tsx` | Same `<Sheet>` migration; also fixed a stray gradient CTA (F-09 violation) and an `sm:` breakpoint split (F-08 violation). |
| `src/components/pipeline/DealCard.tsx` | 3-dot menu now uses the shared `.dropdown-menu` origin-aware scale-in (previously unstyled) and dismisses on Escape. Also threads the new `animateEntrance`/`cardIndex` stagger props. |
| `src/components/pipeline/Column.tsx`, `PipelineBoard.tsx` | Wired up the previously-defined-but-unused `.deal-card-enter` entrance animation for filter/search-driven list changes, gated to never fire on first paint or during an active drag. |
| `src/components/pipeline/PipelineToolbar.tsx` | Sort dropdown now dismisses on Escape (matching the DealCard menu fix). |
| `src/components/pipeline/AddDealModal.tsx` | Double-submit guard on `handleSubmit`. |
| `src/components/deals/DocumentTracker.tsx` | "Show missing only" now folds received docs via `.collapsible-row` instead of hard-cutting them from the list. |
| `src/components/ui/ProgressBar.tsx` | Width transition now uses `var(--ease-out)` instead of the bare CSS `ease` keyword. |
| `src/components/deals/CommissionCalc.tsx` | Rate fields (Dev Rate, Co-Broker Split, CWT Rate) clamp out-of-range input instead of silently rejecting it; `exportCommission()` surfaces a toast when the browser blocks the summary pop-up. |
| `src/components/deals/InteractionLog.tsx` | Delete now reverts + toasts on failure (was optimistic-only, no failure path); Cancel/header-toggle reset the form; log-form reveal now fades in via `.tab-panel`. Double-submit guard added. |
| `src/components/contacts/ContactActivityTimeline.tsx` | Same delete-failure-feedback fix as InteractionLog. |
| `src/components/inventory/AddInventoryModal.tsx` | Double-submit guard on `handleSubmit`. |
| `src/app/dashboard/deals/[id]/DealDetailView.tsx` | Back button now uses `router.back()` (with a `window.history.length` fallback to Pipeline) instead of a hardcoded `Link` to `/dashboard/pipeline`. |
| `src/app/globals.css` | Generalized `.priority-row` → `.collapsible-row` (no longer follow-up-specific; now shared by Command Center and Documents). |

## 4. Motion and feedback conventions established

- **Confirmed-only list removal.** A row only leaves a list once its action is confirmed by the server — never speculatively. This matches the pre-existing PipelineBoard archive/delete convention and is now also true for FollowUpDrawer's snooze (previously removed unconditionally regardless of success) and for the two interaction-delete surfaces (which already were optimistic-then-revert — kept, just completed the missing revert+toast half).
- **`.collapsible-row` / `.collapsible-row-inner`** — a generic grid-`template-rows` collapse (opacity + height) for any row leaving or re-entering a list without a hard cut. Used by Command Center (confirmed removal) and Documents (pure CSS-driven filter fold, no JS timer needed since nothing is actually removed from the array). Reduced-motion collapses it to an instant height change + short opacity crossfade.
- **Filter-driven entrance (`.deal-card-enter` on Pipeline).** Cards fade+slide in when a filter/search/sort change reveals them — gated so it never fires on first page load and never during an active drag (would fight the DragOverlay's own animation). Cards stagger up to 5 at 40ms steps using the previously-unused `cardIndex` prop.
- **F-06 (revert + toast + retry) is now the *complete* pattern everywhere a list mutation can fail**, including the two spots that were missing the failure half: FollowUpDrawer snooze, and interaction-delete (both locations).
- **Sheet stacking.** Any future stacked-modal scenario (a sheet opened from within another sheet) gets correct Escape/scroll-lock behavior for free via the shared primitive's open-sheet stack — no per-instance coordination needed.
- **Popover consistency.** Any dropdown/menu should use the shared `.dropdown-menu` class (origin-aware scale-in, respects reduced motion) and should dismiss on Escape — now true for both dropdowns in the app (DealCard menu, PipelineToolbar sort).

## 5. Changed files and commits

All on `revamp/phase-6a`, in order:

```
a0e04df  fix(command-center): confirmed-only snooze/log removal with collapse + rollback toast
3ed7a5c  fix(field-notebook): rollback+toast on failed interaction delete, reset log form on close
140dd1a  feat(pipeline): wire up filter-transition entrance animation on deal cards
3d1bb79  fix(docs+commission): smooth missing-doc filter, clamp rate inputs, PDF export feedback
6872f7f  fix(overlays): stacked-sheet Escape/scroll-lock, migrate hand-rolled modals, popover polish
cba70cd  fix(nav): Deal Detail Back returns to actual origin, not a hardcoded route
```

17 files touched total (see §3). No file outside `src/components/**`, `src/app/dashboard/**`, and `src/app/globals.css` was modified.

## 6. Tests and browser checks completed

- `npx tsc --noEmit` — clean before every commit above.
- `npx vitest run` — 43/43 green, unchanged, before every commit above (no test files needed changes; all fixes were either pure-CSS/animation or one-line guard/behavior corrections with no new business logic to unit-test).
- Browser verification per group, at 1280×800 (desktop) and 375×812 (mobile), using the dev server with the `DEV_USER_ID` bypass:
  - **Command Center:** live snooze (persists after reload, badge count updates correctly), simulated-failure snooze (toast + retry, item stays), collapse animation on both success paths, mobile bottom-sheet variant.
  - **Field Notebook:** full log/save/cancel/reopen flow on the deal Activity tab; simulated-failure delete → rollback → retry toast.
  - **Pipeline:** stage filter and search filter apply/clear, staggered entrance confirmed on affected cards only, initial load stays instant, mobile rendering. Drag-and-drop itself verified by code review only (see note below).
  - **Documents & Commissions:** status cycling, missing-only filter fold/unfold both directions, dev-rate clamp (25 → 20, recalculates to the correct ₱ figure), simulated pop-up-blocked toast.
  - **Forms & Overlays:** reproduced the stacked-dialog Escape bug, confirmed the fix (topmost closes first, focus restored at each step), DealCard menu entrance + Escape dismissal, mobile rendering.
  - **Navigation:** deep-linked deal (no history) Back falls through to Pipeline correctly; Pipeline (with a filter applied) → deal detail → Back returns via real browser history; mobile bottom-tab active state confirmed on a non-Pipeline route.
- Server/console logs checked after each change via `preview_logs` and fresh reloads; the only errors observed were confirmed **stale HMR cache entries** from earlier mid-edit states (a known artifact of this dev environment, documented in the Phase 6A handoff) — never live errors against the current file contents.
- One environment incident: the dev server hit a memory threshold mid-session and auto-restarted, producing a transient `ChunkLoadError` unrelated to any code change here; resolved by a page reload.

## 7. Keyboard, touch, and reduced-motion evidence

- **Keyboard:** Escape correctly dismisses (in order, topmost-first) stacked Command Center + QuickLogSheet dialogs, the DealCard 3-dot menu, and the PipelineToolbar sort dropdown. Focus is restored to the triggering element at each step (visible focus ring confirmed in screenshots).
- **Touch:** mobile bottom-sheet variants of Command Center and QuickLogSheet verified at 375px; touch targets unchanged (no touch-target-affecting edits in this phase).
- **Reduced motion:** every new/modified animation (`.collapsible-row`, the Pipeline entrance stagger) has an explicit `@media (prefers-reduced-motion: reduce)` override collapsing it to an instant state change or short opacity crossfade, matching the existing pattern for `.deal-card-enter`/`.modal-sheet`/`.modal-dialog`. **Not verified via live emulation** — this harness has no `prefers-reduced-motion` toggle exposed to the browser-automation tools used this session (unlike `resize_window`'s `colorScheme` param, there's no motion equivalent). Verified by code review and pattern-matching against the already-shipped, already-verified reduced-motion CSS instead.

## 8. Known remaining visual inconsistencies

- `InteractionLog.tsx` (deal-detail Activity tab) is still **not** on the `Card`/`PageHeader`/design-token system — it hand-rolls raw Tailwind `gray-*` classes and plain `<input>`/`<textarea>` elements rather than the `Field` primitives. This phase only fixed its *interaction* bugs (delete failure feedback, double-submit, form-reset-on-cancel); the visual reskin itself was out of scope (a Phase 6-style token migration, not an interaction fix) and is a real, pre-existing gap.
- `GCashModal.tsx` still has hardcoded Tailwind gray-* classes — flagged in the Phase 6B handoff as deliberately left untouched (out of that task's file list) and never picked up since.
- Icon-only delete buttons in `InteractionLog.tsx` and `ContactActivityTimeline.tsx` use `title="Delete"` but no `aria-label` — a minor pre-existing a11y gap, not introduced or fixed this phase.

## 9. Issues intentionally deferred to Phase 8

- `InteractionLog.tsx` visual reskin onto `Card`/`Field` tokens (see §8).
- `GCashModal.tsx` token sweep (see §8).
- `aria-label` additions for the icon-only delete buttons noted in §8.
- Phase 6B's Slice 11.2 (five mandated global audits) and 11.3 (middleware memo) — still not executed. Recommend running these as a discrete Phase 8 pre-task, since they're audits of the whole Phase 6 diff, not something Phase 7's per-group interaction work substitutes for.
- The pre-existing `src/proxy.ts` vs `src/middleware.ts` naming defect (CSP-with-nonce is not running today) — confirmed **still present**, confirmed **still not touched** this phase, per the explicit instruction not to silently fix it. This needs its own explicitly-authorized session.

## 10. Landing-page work deferred to Phase 8.5

Not touched this phase, confirmed via `git diff --stat` against every file changed since the pre-Phase-7 baseline (commit `11b9234`) — zero files under the landing/marketing surface appear in the diff. Phase 9.1 (landing recolor sweep) was already completed in Phase 6B, before this phase began; nothing further was done or needed here.

## 11. Decisions Phase 8 must not reopen

Carried forward from Phase 6A/6B (still true, untouched by this phase):

1. Follow-ups is a drawer trigger on both breakpoints, never a route; mobile keeps the bell as a 6th tab; canonical nav order Pipeline · Contacts · Inventory · Team · Settings.
2. Light-only theming. `ThemeProvider` pinned; `ThemeToggle` unrendered; `.dark` tokens inert.
3. The semantic `-text` hex values and the 8 stage hex values are contrast-tested constants (`design-tokens.ts` + the vitest contrast test).
4. F-08: layout switches at `lg` only; affordance visibility switches on `(hover:hover) and (pointer:fine)`. No `md`/`sm` splits — this phase found and fixed one more stray `sm:` split (`SoftUpgradeModal`).
5. F-09: no gradients inside the CRM; this phase found and fixed one more stray gradient (`SoftUpgradeModal`'s CTA).
6. Money is integer centavos end-to-end; Fields are presentation-only.
7. The closed primitive-extraction set in `src/components/ui/` is not to be expanded without reopening the plan — this phase added no new primitives, only extended and generalized one existing CSS pattern (`.collapsible-row`).

New from this phase:

8. **A list row only leaves a list once its removing action is confirmed by the server** — never speculatively, even for fast/low-risk actions. Do not reintroduce optimistic-then-unconditional removal (the exact bug fixed in FollowUpDrawer's snooze this phase).
9. **`Sheet.tsx`'s open-sheet stack is the mechanism for correct Escape/scroll-lock behavior across stacked modals.** Do not add a second, uncoordinated `window.addEventListener("keydown", ...)` for Escape handling in a new modal component — reparent onto `<Sheet>` instead, exactly as `QuickLogSheet` and `SoftUpgradeModal` were migrated this phase.
10. **Deal Detail's Back button uses `router.back()`, not a hardcoded parent route.** A deal can be opened from many different parent screens; do not reintroduce a fixed `href`.

---

**Phase 7 ends here. Do not proceed into Phase 8 or landing-page work without owner instruction.**
