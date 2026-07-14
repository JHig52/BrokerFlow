# Phase 4 — Pre-Implementation Audit of the Approved Revamp

**Date:** 2026-07-15
**Auditor:** Claude (Fable 5), pre-implementation review
**Inputs audited:** `Phase2DESIGN.md` (frozen visual tokens/foundations), `Phase3SCREEN-SYSTEM.md` (IA / layout / screen system), verified against the live codebase (`src/`) and measured against WCAG 2.1 AA.

> **Status of this document:** Findings only. **No recommendation in this file is approved by default.** Each finding carries a `Decision:` field to be filled by the product owner: `ACCEPTED` (amend the phase docs / implementation plan accordingly), `REJECTED` (proceed as originally specced), or `DEFERRED` (log for a later phase; implementation proceeds without it). Until a finding is marked, treat it as **PENDING** and do not act on it.
>
> This audit modifies no application code and no approved documents.

**Overall verdict:** The revamp structure is sound — Phase 3 §11's current-state inventory is unusually rigorous and its line-number claims spot-checked accurate. However, four findings are **blockers** that will produce visible defects or implementation dead-ends if development starts on the documents as written.

---

## Priority 1 — Blockers (resolve before any implementation)

### F-01 · Follow-ups navigation proposal contradicts itself and strands the core loop on mobile

- **Category:** Structural contradiction / mobile field-use failure
- **Where:** Phase 3 §5.1 vs §10.1
- **Finding:** §5.1 says the FollowUpDrawer is "triggered from whichever nav surface (sidebar button or **bottom-tab icon**) is currently visible." §10.1's proposed canonical order removes Follow-ups from the mobile bar entirely (5 tabs, "never a nav destination"). Both cannot be true, and neither specifies where the mobile trigger — or its overdue-count badge, the signal PRODUCT.md's success narrative depends on ("opens the app in the morning, sees exactly who needs a follow-up") — lives. Follow-ups is also a paid feature; removing its surface degrades the free-tier upsell path.
- **Recommendation:** Decide explicitly before the nav shell is built: (a) keep a bell in the 5-item mobile bar as a drawer-trigger tab (tap opens sheet, no route), or (b) relocate the badge/trigger to an always-visible surface (e.g. Pipeline header). Amend §5.1/§10.1 to match.
- **Decision:** ACCEPTED (ACCEPTED / REJECTED / DEFERRED)
- **Notes:**

### F-02 · "Light only" collides with a live dark-mode system the spec doesn't know exists

- **Category:** Behavior regression / spec factual error
- **Where:** Phase 2 §10.2, Phase 3 §3 vs `src/components/providers/ThemeProvider.tsx`, `src/app/layout.tsx:55`, `src/components/settings/ThemeToggle.tsx`
- **Finding:** Phase 2 §10.2 claims the codebase has "only two bare tokens" for dark mode. Verified false: `ThemeProvider` is mounted in the root layout, **defaults to "system"**, and toggles `.dark` on `<html>`, flipping `--background`/`--foreground` while all `--ds-*` tokens stay light. Any user on a system-dark device (or with `brokerflow_theme: "dark"` already persisted in localStorage) will get a half-dark render of the new light-only design. Neutralizing the provider is a functional change the doc's own scope rule prohibits, so it must be explicitly authorized. `ThemeToggle.tsx` exists but is currently unrendered — flagged so nobody wires it up during the reskin.
- **Recommendation:** Amend the spec to authorize: pin theme resolution to light (or remove the provider), define migration for stored preferences, and mark `ThemeToggle` as out of scope.
- **Decision:** ACCEPTED (ACCEPTED / REJECTED / DEFERRED)
- **Notes:**

### F-03 · Semantic status colors fail the product's own WCAG AA target where used most

- **Category:** Accessibility / token defect
- **Where:** Phase 2 §2 semantic tokens; used for stale-day pills and document status chips (small text)
- **Finding (measured):**

  | Pair | Ratio | AA small-text (4.5:1) |
  |---|---|---|
  | warning `#D97706` on `#FFFBEB` | 3.07 | FAIL |
  | success `#16A34A` on `#F0FDF4` | 3.15 | FAIL |
  | info `#0284C7` on `#F0F9FF` | 3.84 | FAIL |
  | danger `#DC2626` on `#FEF2F2` | 4.41 | FAIL |
  | text-subtle `#747686` on `#FAFBFC` | 4.33 | FAIL |
  | text-subtle `#747686` on `#F2F2F5` | 4.02 | FAIL |

  The product's stated context is bright outdoor light on low-end Android; document status is the #1 Deal-detail task. These tokens are being frozen on the wrong side of borderline.
- **Recommendation:** Split each semantic into a *text* role (one step darker, e.g. amber-700/green-700-class values) and the existing *icon/border* role; darken `--ds-text-subtle` one step. Re-verify ratios before freeze.
- **Decision:** ACCEPTED (ACCEPTED / REJECTED / DEFERRED)
- **Notes:**

### F-04 · Three of the eight stage colors are visually the same color; token names don't match stage ids

- **Category:** Generic design decision / accessibility / naming drift
- **Where:** Phase 2 §2 stage tokens vs `src/types/deals.ts:18-25`
- **Finding (measured):** Site Visit Done `#818CF8`, Reservation `#7C3AED`, CTS `#A855F7` measure 1.17–1.9:1 apart — indistinguishable as dots at arm's length outdoors and worse under color-vision deficiency. Dots also measure ~2.5:1 against white, below the 3:1 non-text-contrast minimum. This contradicts the doc's own justification ("8 distinct real states an agent must tell apart at a glance"). The palette is stock Tailwind defaults being canonized as brand tokens. Embedded conflicts: RFO yellow-500 vs the "gold is rare, never functional" rule; Loan orange-400 vs the warning semantic `#D97706`. Separately, token names (`--stage-site-visit-1`, `--stage-reservation`, `--stage-cts`, `--stage-loan`) do not match actual stage ids (`site_visit_scheduled`, `site_visit_done`, `reservation_fee_paid`, `cts_signed`, `loan_financing`) — every implementer will hand-build the mapping.
- **Recommendation:** Re-derive 8 hues with real hue *and* luminance separation; always pair dots with labels/counts; rename tokens to match stage ids.
- **Decision:** ACCEPTED (ACCEPTED / REJECTED / DEFERRED)
- **Notes:**

---

## Priority 2 — High (fix in the spec before it's treated as source of truth)

### F-05 · No form/input system exists in either document

- **Category:** Component-system weakness / missing spec
- **Where:** Phase 2 (no input tokens at all), Phase 3 §5.3/§9
- **Finding:** Deal detail is the field-heaviest surface (property-type-conditional groups, inline PATCH edits); Add Deal has typeahead + duplicate warning; `AddInventoryModal` has ~25 fields; CSV import has a preview table. Yet there is no focus-ring spec, no error/validation text style, no disabled state, no select/date/textarea treatment. Phase 3 §9 punts to a reference doc. This is the exact gap that produced the per-screen drift this phase exists to kill.
- **Recommendation:** Add a form-field section to Phase 2 (input, select, textarea, date, focus ring, error text, disabled) before Deal detail implementation begins.
- **Decision:** ACCEPTED (ACCEPTED / REJECTED / DEFERRED)
- **Notes:**

### F-06 · Failure feedback for optimistic writes is an unspecified state class

- **Category:** Missing states / mobile field-use failure
- **Where:** Phase 2 §9 ("the fast press-scale is the only confirmation the user needs"), Phase 3 §7
- **Finding:** Nothing specifies what happens when the network *doesn't* catch up — failed stage PATCH, document-status cycle, inventory toggle, on one bar of signal (the product's stated context). No toast spec, no revert pattern, no retry statement. The design-system kit includes a Toast primitive; neither phase adopts it. Related (preserved behavior, not a regression): swipe-right-to-archive fires at 60px/500ms on a horizontally scrolling board with no immediate undo (restore is buried in the Archived view) — logged for a future behavior phase.
- **Recommendation:** Spec the failure path once, globally: revert optimistic state + toast with retry. Adopt Toast into the shared component set.
- **Decision:** ACCEPTED (ACCEPTED / REJECTED / DEFERRED)
- **Notes:**

### F-07 · §6's key-states claim is false — several screens have no loading/empty coverage

- **Category:** Missing states / spec factual error
- **Where:** Phase 3 §6 vs `src/app/dashboard/**`
- **Finding:** "Every screen already has, and keeps: default, loading, empty, error" — verified: only `pipeline`, `inventory`, `deals/[id]`, `settings` have `loading.tsx`. Contacts (list + detail), Team, Broker, Broker agent-detail, Billing, and Admin GCash have none. Broker-with-zero-agents and empty-Admin-queue empty states are uninventoried. Under the "restyled, not restructured" scope rule, creating these from nothing needs explicit authorization or it will be skipped.
- **Recommendation:** Amend §6 to enumerate the missing route states and authorize their creation as part of this phase.
- **Decision:** ACCEPTED (ACCEPTED / REJECTED / DEFERRED)
- **Notes:**

### F-08 · Two competing breakpoint systems are being preserved

- **Category:** Structural problem / implementation risk
- **Where:** Phase 3 §5.1/§5.2/§11.6 vs `FAB.tsx` (`md:hidden`), `DealCard.tsx:171` (`md:opacity-0 md:group-hover:opacity-100`), nav shell (`lg`)
- **Finding:** The nav shell switches at `lg` (1024px) but the FAB and the 3-dot hover-reveal switch at `md` (768px). In 768–1023px, tablets get mobile chrome with no FAB and hover-hidden card menus on touch. §5.2's touch/pointer rule is correct but described as "same two behaviors that exist today," which invites re-implementing the breakpoint bug.
- **Recommendation:** One canonical rule in the spec: *layout* switches at `lg`; *affordance visibility* switches on `(hover: hover) and (pointer: fine)` media queries, never breakpoints. Align the FAB to the `lg` shell breakpoint (or pointer query).
- **Decision:** ACCEPTED (ACCEPTED / REJECTED / DEFERRED)
- **Notes:**

### F-09 · The navy recolor needs a hardcoded-color sweep; the FAB violates Phase 2 today

- **Category:** Implementation risk / spec conflict
- **Where:** `globals.css` (already navy) vs hardcoded violet/`#6C47FF` in: `contacts/page.tsx`, `contacts/[id]/page.tsx`, `InteractionLog.tsx` (Deal detail Activity tab), `inventory/page.tsx`, `CSVImportModal.tsx`; plus `FAB.tsx` gradient
- **Finding:** `--ds-brand` is already navy in code, but hardcoded violet utilities survive inside in-scope screens; Phase 3 has no sweep checklist, so the reskin will ship mixed violet/navy screens. `FAB.tsx` uses a brand **gradient** fill while Phase 2 bans gradients in the CRM — "kept exactly as-is" (§5.1) and "no gradients" (§4) cannot both hold. Note also the token change bleeds into out-of-scope surfaces (landing, checkout, `/broker/[token]` — violet remains in `BrokerView.tsx`) that share `globals.css`; confirm whether that bleed is intended.
- **Recommendation:** Add an explicit hardcoded-color sweep checklist (files above) to the implementation plan; resolve the FAB gradient conflict (flat brand fill per Phase 2, or an explicit exception).
- **Decision:** ACCEPTED (ACCEPTED / REJECTED / DEFERRED)
- **Notes:**

---

## Priority 3 — Worth correcting, lower stakes

### F-10 · §5.1's FAB rationale is factually wrong; the affordance itself is misleading

- **Category:** Spec factual error / UX debt (behavior preserved)
- **Where:** Phase 3 §5.1 vs `src/components/layout/FAB.tsx`
- **Finding:** The code hides the FAB on Settings/Broker/Deal-detail because they have "no add-item context" — not "their own contextual add button" as §5.1 claims. The global FAB is a **plus icon that navigates to Pipeline** (aria-label "Go to pipeline"); on Contacts/Inventory it reads as add-contact/add-unit. Preserving the behavior is in scope, but the incorrect spec text invites an implementer to "fix" it into an add action — an unauthorized behavior change.
- **Recommendation:** Correct the §5.1 wording; log the navigate-vs-add affordance as a candidate for a future behavior phase.
- **Decision:** ACCEPTED (ACCEPTED / REJECTED / DEFERRED)
- **Notes:**

### F-11 · px/rem contradiction in the type scale; 9px eyebrow is a silent downgrade

- **Category:** Accessibility / spec inconsistency
- **Where:** Phase 2 §1 vs shipped 10px eyebrows (`contacts/page.tsx:70`, `settings/page.tsx:94,104,169,187`, `inventory/page.tsx:611`)
- **Finding:** §1 mandates a "fixed **rem** scale" but every token is authored in px (blocks user font-size scaling; WCAG 1.4.4 resize-text risk). `--text-eyebrow` is 9px where all four shipped screens use 10px — the spec silently shrinks the smallest text in a sunlight-context product.
- **Recommendation:** Author tokens in rem; floor the eyebrow at 10px.
- **Decision:** ACCEPTED (ACCEPTED / REJECTED / DEFERRED)
- **Notes:**

### F-12 · Component extraction list is too small to stop drift

- **Category:** Component-system weakness
- **Where:** Phase 3 §5.4/§9 (PageHeader / Card / FilterPill only)
- **Finding:** The inventory itself shows further repeated patterns: bottom sheet/drawer (`FollowUpDrawer`, `QuickLogSheet`, `CreateDealSheet` — the `modal-backdrop`/`modal-sheet` convention), the Deal-detail tab bar, skeleton blocks, list rows, search inputs, sort dropdowns, count badges. `TurnedOverCelebration` and `PerDealPrompt` appear in §11.4 data flows but in no restyle inventory — they will be missed or improvised.
- **Recommendation:** Make the extraction list the closed set of shared primitives; add the two missed modals to the restyle inventory.
- **Decision:** ACCEPTED (ACCEPTED / REJECTED / DEFERRED)
- **Notes:**

### F-13 · Broken source-of-truth cross-references between the two documents

- **Category:** Documentation defect
- **Where:** Phase 2 header links `./SCREEN-SYSTEM.md`; Phase 3 header links `./DESIGN.md`; actual files are `Phase2DESIGN.md` / `Phase3SCREEN-SYSTEM.md`
- **Recommendation:** Fix both links (or rename files to match).
- **Decision:** ACCEPTED (ACCEPTED / REJECTED / DEFERRED)
- **Notes:**

### F-14 · The frozen baseline contains its own unresolved homework

- **Category:** Implementation risk / process
- **Where:** Phase 3 §11.3 ("verify `FREE_DEAL_LIMIT` enforcement", "interaction-log gating — check current state"), §11.7 ("verify `AddInventoryModal` field parity"), and §10's three unresolved sign-offs (nav order, consolidation scope, Admin GCash treatment)
- **Finding:** "Verify before assuming" items sit inside a baseline labeled "preserve exactly," and the doc itself says implementation must not proceed until §10 items are confirmed. These are open questions inside a frozen contract.
- **Recommendation:** Resolve all five items now and record the answers in Phase 3 before development starts.
- **Decision:** ACCEPTED (ACCEPTED / REJECTED / DEFERRED)
- **Notes:**

---

## Verified clean (no action needed)

- Phase 3 §11 inventory line-number claims spot-checked accurate: nav duplication (`SideNav`/`BottomNav`), `DealCard` swipe thresholds (60px / 500ms), badge wiring via `DashboardDataProvider`, admin env-allowlist gating.
- Keeping `UpgradeGate` / `BlurGate` / `SoftUpgradeModal` as three distinct patterns (§5.7) is the right call.
- The light-only *decision* is well-reasoned for the field context — the defect is only the unhandled ThemeProvider (F-02).
- Consolidation targets in §5.1–§5.4 are real duplication, correctly identified.

## Decision summary

| ID | Finding | Priority | Decision |
|---|---|---|---|
| F-01 | Follow-ups mobile trigger contradiction | P1 | PENDING |
| F-02 | Live dark-mode system vs light-only spec | P1 | PENDING |
| F-03 | Semantic colors fail WCAG AA | P1 | PENDING |
| F-04 | Stage colors indistinguishable; token naming drift | P1 | PENDING |
| F-05 | No form/input system specced | P2 | PENDING |
| F-06 | Optimistic-write failure feedback unspecified | P2 | PENDING |
| F-07 | Missing loading/empty states, falsely claimed present | P2 | PENDING |
| F-08 | Competing md/lg breakpoint systems | P2 | PENDING |
| F-09 | Hardcoded violet sweep needed; FAB gradient conflict | P2 | PENDING |
| F-10 | FAB spec rationale wrong; misleading affordance | P3 | PENDING |
| F-11 | px/rem contradiction; 9px eyebrow downgrade | P3 | PENDING |
| F-12 | Component extraction list incomplete | P3 | PENDING |
| F-13 | Broken doc cross-references | P3 | PENDING |
| F-14 | Unresolved verify/sign-off items in frozen baseline | P3 | PENDING |
