APPROVAL STATUS: APPROVED

> Phase 2 of the BrokerFlow design workstream. Approved and frozen by the product owner. This document is the implementation source of truth for all visual tokens and foundational principles — typography, color, spacing, borders, surfaces, shadows, radii, iconography, navigation language, data visualization style, and mobile interaction principles. Do not diverge from these values without re-opening this phase.
>
> Companion document: [`phase-3-experience-shape.md`](./phase-3-experience-shape.md) (Phase 3 — information architecture, layouts, responsive behavior, shared screen patterns), which is built on top of this contract.

---

## 0. Brand brief

BrokerFlow is a mobile-first pipeline and operations tool for independent Philippine real estate agents. It replaces the spreadsheet-and-group-chat workflow most agents run today. Brand personality: **Sharp · Reliable · Fast.** Reference point is Linear — confident, minimal, high information density without feeling cramped. Anti-references: Salesforce/HubSpot (dense, corporate, tab-heavy) and "colorful startup SaaS" (gradient cards, hero-metric theatrics, glass cards).

Numbers are heroes — the product's own design principle is to prefer a stat over a sentence wherever possible. Sharp, reliable, fast tone; no hype, no emoji.

### Sources this system was built from

- **Codebase** — `BrokerFlow/brokerflow` (Next.js 16 / React 19 / Tailwind 4). Contains the full app (`src/app/dashboard/*`, `src/components/*`), `PRODUCT.md` (brand brief, personas, design principles), and `src/app/globals.css` (the real color/shadow/radius/easing tokens this document is reverse-engineered from).
- No design-system definition file existed in the codebase prior to this document (no Storybook, no tokens package) — tokens and components here are reverse-engineered from actual usage across `globals.css` and the component tree, not invented from a generic template.

---

## 1. Typography

Geist runs 95% of the product — a grotesk with no personality of its own, chosen so it disappears under the numbers. Newsreader appears only at brand moments: the landing hero, onboarding/empty-state headlines, customer quotes, occasional campaign headlines. **It never appears inside the operational CRM.** Geist Mono exists for one reason: pesos and IDs need to line up in a column, and a proportional font makes ₱2,450,000 lie to the eye.

### Fonts

```css
--font-sans:  'Geist', system-ui, -apple-system, 'Segoe UI', sans-serif;
--font-mono:  'Geist Mono', ui-monospace, 'SFMono-Regular', Menlo, monospace;
--font-serif: 'Newsreader', Georgia, 'Times New Roman', serif;
```

The codebase loads Geist / Geist Mono via `next/font/google` (fetched and self-hosted at Next.js build time) — there are no vendored font binaries in the repo to copy. Newsreader is a net-new addition per the brand brief and also has no local files yet.

### Type scale

```css
/* Display / hero — Newsreader, brand moments only. Never inside the operational CRM. */
--text-display-1: 700 clamp(36px, 6vw, 64px)/1.05 var(--font-serif);
--text-display-2: 500 clamp(28px, 4vw, 44px)/1.1 var(--font-serif);
--text-quote:     italic 500 clamp(20px, 2.4vw, 28px)/1.4 var(--font-serif);

/* Product headings — Geist */
--text-h1: 800 24px/1.15 var(--font-sans);   /* page titles, e.g. "Pipeline" */
--text-h2: 700 20px/1.2 var(--font-sans);    /* section headers */
--text-h3: 600 15px/1.25 var(--font-sans);   /* card/column headers */

/* Body */
--text-body-lg: 400 16px/1.6 var(--font-sans);
--text-body:    400 14px/1.5 var(--font-sans);
--text-body-sm: 400 13px/1.45 var(--font-sans);

/* UI micro-copy */
--text-label:      600 13px/1.3 var(--font-sans);
--text-eyebrow:    700 9px/1 var(--font-sans);   /* letter-spacing .15em, uppercase */
--text-caption:    500 11px/1.3 var(--font-sans);
--text-metric:     800 24px/1 var(--font-sans);  /* summary-strip numbers */
--text-metric-lg:  800 32px/1 var(--font-sans);

/* Monospace — commission figures, IDs */
--text-mono: 500 14px/1.4 var(--font-mono);

--tracking-tight:  -0.02em; /* headings */
--tracking-normal: 0;
--tracking-wide:   0.04em;  /* eyebrows/uppercase labels */
--tracking-widest: 0.15em;
```

**Product-register rule (applies inside the dashboard, not the landing page):** one family (Geist) carries headings, buttons, labels, body, and data — no display/body pairing inside the operational CRM. Use the **fixed rem scale above**, not a fluid/clamp scale; dashboard users view at consistent DPI, and a shrinking h1 inside a sidebar looks worse, not better. Scale ratio between steps stays tight (roughly 1.125–1.2) — more type elements exist in product UI than on brand surfaces, and exaggerated contrast creates noise. Line length still applies for prose (65–75ch); tables and compact UI can run denser (120ch+ is fine for a table).

---

## 2. Color hierarchy

Near-white neutral surfaces with a single brand accent — navy blue, re-derived from the logo's checkmark blue (previously violet `#6C47FF`, which had no relation to the mark). Gold, from the logo's window panes, is a rare highlight only — never a fill/interactive color, since it fails text contrast on white. Semantic colors are used sparingly and functionally (document status, stale-day pills) — never decoratively.

```css
:root {
  /* Backgrounds */
  --ds-bg:            #FFFFFF;
  --ds-bg-soft:       #FAFBFC;
  --ds-bg-medium:     #F2F2F5;
  --ds-bg-strong:     #EDEDF0;

  /* Brand (logo-derived navy blue — the single accent) */
  --ds-brand:         #1E40AF;
  --ds-brand-strong:  #16307F;
  --ds-brand-soft:    #DCE6FB;
  --ds-brand-softer:  #EEF3FD;
  --ds-brand-medium:  #A9C0F0;

  /* Gold (logo window-pane accent) — rare highlights only: badges, a
     "Recommended" tag. Never a fill/interactive color (fails contrast on white). */
  --ds-gold:          #F7C11F;
  --ds-gold-bg:       #FEF7E0;
  --ds-gold-border:   #FBE4A0;

  /* Text */
  --ds-text-heading:  #131316;
  --ds-text-body:     #5E5F6E;
  --ds-text-subtle:   #747686;
  --ds-text-brand:    #1E40AF;
  --ds-text-white:    #FFFFFF;

  /* Borders */
  --ds-border:        #E8E8EC;
  --ds-border-medium: #DFDFE3;
  --ds-border-dark:   #1F1F25;

  /* Semantic status — document status, stale-day pills, functional only */
  --ds-success:        #16A34A;
  --ds-success-bg:     #F0FDF4;
  --ds-success-border: #BBF7D0;
  --ds-warning:        #D97706;
  --ds-warning-bg:     #FFFBEB;
  --ds-warning-border: #FDE68A;
  --ds-danger:         #DC2626;
  --ds-danger-bg:      #FEF2F2;
  --ds-danger-border:  #FECDD3;
  --ds-info:           #0284C7;
  --ds-info-bg:        #F0F9FF;
  --ds-info-border:    #BAE6FD;

  /* Pipeline stage dots (8 PH sales stages) */
  --stage-new-lead:      #9CA3AF; /* gray-400 */
  --stage-site-visit-1:  #60A5FA; /* blue-400 */
  --stage-site-visit-2:  #818CF8; /* indigo-400 */
  --stage-reservation:   #7C3AED; /* violet-500 */
  --stage-cts:           #A855F7; /* purple-500 */
  --stage-loan:          #FB923C; /* orange-400 */
  --stage-rfo:           #EAB308; /* yellow-500 */
  --stage-turned-over:   #22C55E; /* green-500 */
}
```

**Color strategy:** Restrained (product register default). A single surface may earn Committed treatment (e.g. an onboarding welcome screen), but Restrained is the floor for the operational CRM. Accent color is reserved for primary actions, current selection, and state indicators — never decoration. A second neutral layer (`--ds-bg-soft` / `--ds-bg-medium`) distinguishes sidebars/toolbars/panels from content surfaces.

---

## 3. Spacing & density

4px base scale, tight and information-dense (Linear-like) but never cramped — 8–16px is the default component padding rhythm. Touch targets stay ≥44×44px regardless of visual density (PRODUCT.md accessibility rule).

```css
--space-1:  4px;
--space-2:  8px;
--space-3:  12px;
--space-4:  16px;
--space-5:  20px;
--space-6:  24px;
--space-8:  32px;
--space-10: 40px;
--space-12: 48px;
--space-16: 64px;
--space-20: 80px;

--touch-target-min: 44px;
```

---

## 4. Borders & surfaces

One border weight, one default color: hairline `1px solid var(--ds-border)` (#E8E8EC) everywhere — cards, dividers, inputs. No heavy 2px borders except modal/plan-card selection states (2px brand) — reserving weight for the one moment it means something.

Surfaces stack in three flat steps with no photography, gradient, or blur inside the operational product:

| Token | Hex | Use |
|---|---|---|
| `--ds-bg` | `#FFFFFF` | cards, modals |
| `--ds-bg-soft` | `#FAFBFC` | page canvas |
| `--ds-bg-medium` | `#F2F2F5` | hover states, wells |

The one designed background in the whole system is the landing hero (dark violet-to-navy gradient mesh, faint 48px grid overlay) — reserved for that single brand moment and explicitly **out of scope for the dashboard**.

Transparency/blur: minimal — used only for the landing hero's translucent badge pill and the dark scrim behind modals. No backdrop-blur/glassmorphism anywhere in the operational CRM.

---

## 5. Shadows & radii

Shadows stay low-opacity (0.04–0.08) and appear on hover/drag only — deal cards sit flat at rest so a dense board doesn't look like a stack of floating tiles.

```css
--shadow-2xs: 0 1px rgb(0 0 0 / 0.04);
--shadow-xs:  0 1px 2px 0 rgb(0 0 0 / 0.04);
--shadow-sm:  0 1px 3px 0 rgb(0 0 0 / 0.06), 0 1px 2px -1px rgb(0 0 0 / 0.06);
--shadow-md:  0 4px 6px -1px rgb(0 0 0 / 0.06), 0 2px 4px -2px rgb(0 0 0 / 0.06);
--shadow-lg:  0 10px 15px -3px rgb(0 0 0 / 0.07), 0 4px 6px -4px rgb(0 0 0 / 0.07);
--shadow-xl:  0 20px 25px -5px rgb(0 0 0 / 0.08), 0 8px 10px -6px rgb(0 0 0 / 0.08);

/* Button "glint" inset shadow used on all filled buttons */
--color-1-400: rgba(255,255,255,0.15);
--color-1-700: rgba(0,0,0,0.08);
```

Buttons get an extra inset "glint" shadow (a thin white highlight top + dark shadow bottom) for a subtle 3D press-affordance — this is a distinctive, specific detail, not a generic drop shadow.

Radii scale with the object's importance — never a single `rounded-lg` applied uniformly:

```css
--ds-radius-sm:      4px;    /* small controls */
--ds-radius-default: 8px;    /* most controls */
--ds-radius-base:    12px;   /* cards */
--ds-radius-lg:      16px;   /* deal cards, modals */
--ds-radius-xl:      20px;   /* hero panel (landing only) */
--ds-radius-full:    9999px; /* pills, badges, FAB circle */
```

Cards: white fill, hairline border, 12–16px radius, subtle shadow only on hover/drag (not at rest). Deal cards specifically lift 1px and gain a soft shadow on hover, and rotate 1°+scale 1.05 while being dragged.

### Motion

```css
--ease-out:     cubic-bezier(0.23, 1, 0.32, 1);
--ease-in-out:  cubic-bezier(0.77, 0, 0.175, 1);
--ease-drawer:  cubic-bezier(0.32, 0.72, 0, 1);

--duration-fast:   100ms;
--duration-base:   150ms;
--duration-modal:  200ms;
--duration-drawer: 280ms;
--duration-card:   250ms;
```

Fast and functional, never decorative. Cards fade+slide up 8px on entry with a slight stagger; deal cards scale to 0.985 on touch-press. All motion collapses to opacity-only under `prefers-reduced-motion`. Hover states: subtle background tint shift (`--ds-bg-medium`) on nav rows, border-color shift on filter pills — never a color inversion or heavy shadow pop. Press states: scale-down (0.93–0.97) on buttons/FAB/pills, always paired with a fast transition; no color-darken-only presses.

**Product-register rule:** 150–250ms on most transitions — users are in flow and shouldn't wait for choreography. Motion conveys state (change, feedback, loading, reveal), never decoration. No orchestrated page-load sequences; the dashboard loads into a task, it doesn't perform loading.

---

## 6. Iconography

No icon font, no SVG sprite, no icon npm package (no Lucide/Heroicons/etc.). Every icon is a hand-authored inline SVG — 24×24 viewBox, stroke-based, `currentColor`, strokeWidth 1.8 (inactive) → 2.5 (active) for nav icons. No emoji anywhere, no unicode-glyph icons.

Current icon inventory (collected into a shared `Icon` component): pipeline (funnel), contacts, inventory, team, bell (follow-ups), settings gear, plus, check, close, search, chevrons, dots-menu, archive box, trash, document, commission (peso), calendar, e-sign.

Third-party payment-method logos (GCash, Maya, GrabPay, Visa, Mastercard, QR Ph, BillEase) are functional brand marks required at checkout, copied verbatim from the codebase's own asset folder — not part of BrokerFlow's own visual identity and not subject to the stroke-icon rules above.

**Logo:** house roofline interlocking with a checkmark, small gold window panes (navy `#0B2A3D` roof/check-shadow, blue `#1E3A8A` checkmark, gold `#F7C11F` windows). Used at 28–56px alongside the "BrokerFlow" wordmark in Geist bold. This is a distinct palette from the product's navy UI accent — don't recolor the mark to match; it's shown as-is.

---

## 7. Navigation language

Desktop gets a fixed 224px sidebar; mobile gets a bottom tab bar — genuinely responsive parity, not a shrunken desktop view. Labels are the agent's own vocabulary (Pipeline, Contacts, Inventory, Team) rather than internal object names. Active state is always weight + brand-blue fill, never a color the eye has to relearn per screen.

Icon weight steps from 1.8px (inactive) to 2.5px (active) — the "on" state reads as weight, not a color swap alone, which also protects the pattern for the rare colorblind-adjacent contrast edge case.

Navigation vocabulary is not up for reinvention per screen: the same primary items, in the same order, appear identically whether the agent is on a phone or a laptop. (The exact canonical order and consolidation of today's two independently-coded nav components is a Phase 3 decision — see `SCREEN-SYSTEM.md`.)

---

## 8. Data visualization style

The product's own rule: prefer a stat over a sentence. Charts are functional, not decorative — a bar for GCI this month, a stage strip for where deals sit in the 8-step PH sales process (New Lead → Site Visit 1 → Site Visit 2 → Reservation → CTS → Loan → RFO → Turned Over) — never a gradient area chart chasing visual drama. Figures set in Geist Mono so pesos align down the column (`font-variant-numeric: tabular-nums` wherever digits stack).

Summary strips (e.g. "12 Active · ₱24.6M Pipeline · 3 Follow-up · 2 Closed") use `--text-metric` / `--text-metric-lg` for the number and `--text-caption` for the label beneath — the number is always the loudest element on the row.

Stage colors (Section 2) are the only place a wide hue range is allowed inside the product, precisely because they encode 8 distinct real states an agent must tell apart at a glance; they are never repurposed as decoration elsewhere.

---

## 9. Mobile interaction principles

Agents work between site visits — one hand on a stair rail, one bar of signal. Principles:

- **Touch targets never drop below 44×44px** — independent of visual/icon size.
- **Primary add-action lives in a thumb-reachable FAB**, not a top-bar button, on mobile; desktop uses an inline header button instead since a floating action button makes no sense with a pointer.
- **Every list assumes offline-lag.** State changes (drag to a new stage, mark a document received, cycle a status) commit optimistically; the fast press-scale (0.93–0.97) is the only confirmation the user needs before the network catches up.
- **No reliance on hover for primary interactions.** Anything hover-revealed on desktop (e.g. a card's overflow menu) must be always-visible on touch — hover is a pointer-fine enhancement, never the only way to discover an affordance.
- **Reduced motion is not optional.** Every transition needs a `prefers-reduced-motion` alternative (typically instant or opacity-only).
- Prefer lightweight rendering over heavy CSS effects — the Philippine mobile context includes a meaningful share of lower-end Android hardware; a design that requires GPU-smooth blur/backdrop-filter to look right is a design that's already failed a real device.

---

## 10. Unresolved — flagged at freeze time

Phase 2 was approved and frozen with the following items still open. They do not block downstream implementation of the tokens above, but should be resolved before they're assumed either way:

1. **Font delivery for previews/specimens.** Any sandboxed preview environment (e.g. an Artifact CSP) that blocks the Google Fonts CDN will render Geist/Newsreader specimens on system-font fallbacks. Token values are exact regardless; only the literal glyphs in such previews are approximate. The production app itself loads real Geist/Geist Mono/Newsreader via `next/font/google` and is unaffected.
2. **Dark mode.** A dark-token direction was explored but never validated against the codebase's existing `.dark` class or confirmed as an actual product requirement — the codebase currently defines only two bare tokens (`--background` / `--foreground`) for it. **Decision needed:** is dark mode in scope at all, given Section 9's "bright outdoor light" usage context argues against it?
3. **Icon set completeness.** Only a representative subset of icons has been individually re-validated against this system pass; the full production set (as enumerated in the codebase's `Icon.jsx`) should be swept for consistency before implementation treats it as complete.
4. **Figma source.** No working Figma file exists; this system was built entirely from codebase reverse-engineering. If a working Figma file surfaces, re-run token/component verification against it.
5. **Landing hero gradient mesh spec.** Referenced by description ("dark violet-to-navy gradient mesh, faint 48px grid overlay") but its exact gradient stops and grid-overlay parameters were never re-derived pixel-for-pixel — treat as directional, not exact, until specified.
