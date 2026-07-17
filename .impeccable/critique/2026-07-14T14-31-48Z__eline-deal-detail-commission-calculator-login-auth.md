---
target: BrokerFlow app-wide design (pipeline, deal detail, commission calculator, login/auth)
total_score: 25
p0_count: 1
p1_count: 1
timestamp: 2026-07-14T14-31-48Z
slug: eline-deal-detail-commission-calculator-login-auth
---
## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 3 | Optimistic updates work well (activity log, doc chips); no confirmation toast on save actions, but that's consistent with PRODUCT.md's "no spinners" intent |
| 2 | Match System / Real World | 3 | PH real-estate vocabulary (CTS Signed, RFO, CWT, Pag-IBIG) used correctly and consistently |
| 3 | User Control and Freedom | 3 | Cancel/back present on forms and detail views; doc-status "tap to cycle" has no visible undo affordance |
| 4 | Consistency and Standards | 1 | Auth screens hardcode `blue-600` (5+ instances) while the entire dashboard uses the `--ds-brand` violet token (8+ instances) — two different products |
| 5 | Error Prevention | 3 | Rate limiting, delete confirmation modal, input validation present |
| 6 | Recognition Rather Than Recall | 3 | Persistent sidebar, back button, always-visible filter pills |
| 7 | Flexibility and Efficiency | 2 | No shortcuts or bulk actions, acceptable given target user is a non-technical field agent, not a power user |
| 8 | Aesthetic and Minimalist Design | 2 | Same white-card-plus-gray-uppercase-label scaffold repeats 31 times across dashboard surfaces with no hierarchy differentiation |
| 9 | Error Recovery | 3 | Inline red error states present in auth flow and forms |
| 10 | Help and Documentation | 2 | No inline help/tooltips; relies on self-explanatory labels, workable but not taught |
| **Total** | | **25/40** | **Middle of the pack — functional, not distinctive** |

## Anti-Patterns Verdict

**Does this look AI-generated?** Not in the classic gradient-hero-metric-card-grid sense — the Kanban pipeline and doc-status chips are genuine domain decisions, not template filler. But it reads as **generic** for a more specific reason: two different design systems are running in the same app.

**LLM assessment**: The dashboard interior (Pipeline, Deal Detail, Commission Calculator) has a real point of view — violet brand accent (`--ds-brand: #6C47FF`), tight Kanban layout, PH-specific data (₱, CWT, Pag-IBIG). It's the auth flow — the very first thing anyone sees — that's the generic-SaaS-template: centered white card on `bg-gray-50`, rounded avatar badge, "Welcome to BrokerFlow / Sign in to your account," Google button, "or" divider, blue primary button. This exact shape ships by default in half the Supabase/Clerk starter templates in existence. It's not wrong, it's just not *BrokerFlow* — it uses `blue-600` instead of the app's own violet, so the first impression looks like an unbranded placeholder that never got finished, then the user lands in a differently-colored, differently-voiced product.

The second generic tell is inside the product itself: `BUYER INFO`, `PROPERTY DETAILS`, `DOCUMENTS`, `COMMISSION CALCULATOR`, and `ACTIVITY` are all rendered as an identical white card + border + shadow + uppercase gray tracked label. Confirmed by grep: this scaffold repeats **31 times** across dashboard pages, and the uppercase-tracked-label pattern appears **18 times**. Nothing on the deal detail page is allowed to be the biggest thing on the screen — commission take-home, the number PRODUCT.md itself calls out as a "hero," gets the same card treatment as a static buyer address field. That sameness, not flatness, is what reads as generic.

**Deterministic scan** (`detect.mjs` against `src/app`, `src/components`, exit code 2, 5 raw findings):
- `side-tab` (warning) — `border-l-4` in `src/app/privacy/page.tsx:30`. Real, but on the legal/privacy page, not a core surface.
- `ai-color-palette` (warning) — `text-indigo-500` on a heading in `src/app/privacy/page.tsx:31`. Real and notable: it's a hardcoded Tailwind indigo, not the app's own `--ds-brand` token, so even where the palette family is right, it's not sourced from the design system.
- `single-font` (warning) — only Geist Sans used app-wide. **False flag for this register**: product register explicitly permits (recommends) one family for product UI. Not an issue here.
- `em-dash-overuse` and `numbered-section-markers` (warning/advisory) — both fired against `globals.css` CSS custom-property declarations (`--shadow-2xs`, `--ds-bg`, etc.), not real body copy or UI section markers. **False positives** — the detector is counting `--` in CSS variable names and the numeric shadow-scale suffixes, not actual page content.

No live browser overlay was injected this pass — findings above come from direct visual inspection of the running app (screenshots taken this session) plus the CLI scan; I didn't spin up a separate live-server injection pass since the app was already open and observed directly.

## Overall Impression

The product doesn't feel generic because it lacks personality — the Kanban board, the ₱-denominated commission math, the doc-status chips are all specific, useful, non-templated decisions. It feels generic because **the app doesn't look like one product.** The login screen (blue, generic-SaaS-shaped) and the dashboard (violet, Kanban-specific) read as two different apps stitched together, and inside the dashboard, every section is styled identically regardless of how important its content is. Fix the brand-color leak at the door and give the hero numbers room to actually be numbers, and most of the "generic" feeling goes away without touching layout structure.

## What's Working

- **The Kanban pipeline itself.** Color-coded stage dots, inline deal count/value per column, drag-and-drop — this is a real structural decision, not a templated dashboard grid. It matches PRODUCT.md's Linear reference well.
- **Domain-correct commission calculator.** CWT and VAT toggles, correct gross → co-broker → CWT → VAT order, PH-specific defaults (10%/5% CWT presets). This is exactly the kind of "earned familiarity" the product register asks for — it doesn't reinvent a form, it gets the domain math right.
- **Motion restraint.** `globals.css` shows real craft here: deal-card hover lift, press-scale feedback, modal slide/scale transitions all sit in the 100–280ms range the product register calls for, and every animation has a `prefers-reduced-motion` fallback. This is above-average discipline, worth knowing before reaching for `/impeccable animate`.

## Priority Issues

**[P0] Auth flow is visually a different product than the dashboard**
- **Why it matters**: Every new user's first five minutes are on `/auth/otp` and `/auth/verify`. Those screens use `blue-600`/`blue-500` (OtpForm.tsx:66,131; VerifyForm.tsx:129,154,168,178) while literally everything past login uses `--ds-brand` violet (DealCard.tsx:136, PipelineBoard.tsx:38,347,355,360). A user's first impression is a generic blue SaaS template; their second impression, one click later, is a completely different-colored, more distinctive product. That whiplash reads as unfinished, not intentional.
- **Fix**: Replace every `blue-*` class in `OtpForm.tsx` and `VerifyForm.tsx` with the `--ds-brand` token family (`bg-[var(--ds-brand)]`, `focus:ring-[var(--ds-brand)]`, etc.) already used everywhere else.
- **Suggested command**: `/impeccable polish src/app/auth`

**[P1] Every dashboard section uses the same white-card-plus-uppercase-label scaffold regardless of importance**
- **Why it matters**: 31 repeats of the identical card pattern, 18 repeats of the uppercase-tracked label, across Buyer Info, Property Details, Documents, Commission, Activity. PRODUCT.md's own design principle #3 says "Numbers are heroes... UI chrome steps back and lets data breathe" — but the commission take-home figure gets the exact same visual weight as a static address field. Nothing on any screen is allowed to be the biggest thing in the room.
- **Fix**: Break the sameness deliberately. Let the commission take-home and deal value be typographically larger/bolder with no card chrome around them; keep cards for genuinely secondary grouped data (doc checklist, buyer contact fields). Not every section needs the same box.
- **Suggested command**: `/impeccable layout src/app/dashboard/deals/[id]`

**[P2] Privacy page uses an off-token color and a side-stripe border**
- **Why it matters**: `text-indigo-500` and `border-l-4` on `src/app/privacy/page.tsx` are both flagged as classic AI-tell patterns, and neither pulls from the app's own `--ds-brand` token — meaning even the "right" purple-family color isn't actually sourced from the design system, it's a coincidence.
- **Fix**: Swap to `--ds-brand`/`--ds-border` tokens; remove or soften the left-border accent.
- **Suggested command**: `/impeccable typeset src/app/privacy`

**[P3] No visual distinction between "field data" and "hero data" anywhere in the app**
- **Why it matters**: This is the layout issue's underlying cause — there's no type-scale or color rule that says "this number matters more." Fixing individual pages will drift back to sameness without a rule.
- **Fix**: Define one explicit hero-number style (larger size, brand color, tabular-nums) and apply it consistently to deal value, commission take-home, and pipeline totals only.
- **Suggested command**: `/impeccable typeset` (system-wide, before touching individual pages)

## Persona Red Flags

**The field agent (PRODUCT.md's own persona — non-technical, phone-first, one thumb, spotty data)**: Logs in via `/auth/otp`, sees a generic blue "Welcome" card that doesn't look like the BrokerFlow they were pitched — momentary "did I open the right app?" hesitation, worse on a slow connection where the dashboard hasn't loaded yet to correct the impression. Once inside, the Kanban board is genuinely fast and thumb-friendly (confirmed at 375px viewport this session) — the product delivers once you're past the door.

**Jordan (First-Timer)**: Opens a deal for the first time and sees five identically-styled white cards stacked vertically (Buyer Info, Property Details, Documents summary is on a separate tab but Commission/Activity are too) with no visual cue for which one matters most right now. Will read top-to-bottom rather than jump to what's actionable, adding scan time on every visit — small tax, paid every single day since PRODUCT.md says these agents use this daily.

## Minor Observations

- The doc-status chips ("Tap to change status") lack a visible hover/focus affordance distinguishing them from static badges until you click — a first-time user may not know they're interactive.
- Commission calculator's CWT/VAT toggles are plain gray `role="switch"` divs with no brand-color "on" state until pressed — confirmed working, but could tie the "on" fill color to `--ds-brand` for consistency with the rest of the app's interactive elements (this may already be the case; screenshots showed a violet fill on toggle — worth confirming it matches the token exactly, not a coincidental Tailwind purple).
- Landing/privacy/terms pages have their own `lp-*` animation classes separate from the dashboard's `deal-card`/`modal-*` motion vocabulary — not wrong, but worth a pass to confirm they share the same easing tokens (`--ease-out` etc.) rather than drifting.

## Questions to Consider

- If someone screenshotted only the login page, would they guess this is the same app as the Kanban board behind it?
- What's the one number on the deal detail page an agent should be able to read from three feet away? Does anything on that screen currently earn that treatment?
- Would removing the card border around "Buyer Info" and "Property Details" (letting them sit on the page background instead) actually lose any information, or just lose a visual habit?
