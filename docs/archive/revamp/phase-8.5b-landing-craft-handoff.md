# Phase 8.5B — Landing Page Craft Handoff

**Branch:** `revamp/phase-6a`  
**Completed:** 2026-07-17  
**Build:** ✅ Clean (`next build`, 46 routes, zero errors)  
**TypeScript:** ✅ `tsc --noEmit` clean  
**Browser verified:** ✅ Desktop 1280×800 + Mobile 375×812  

---

## What Phase 8.5B Was

Production implementation of the approved Phase 8.5A design brief ("The Commission Brief"). Built in a single deliberate pass, verified in-browser at every major section, then corrected before reporting complete.

The previous landing page (`page.tsx`) was a monolithic `"use client"` component. Phase 8.5B replaced it with:

- **`src/app/page.tsx`** — thin server component; exports SEO metadata
- **`src/app/_landing-page.tsx`** — full client component with all landing page code

---

## Creative Direction (from Phase 8.5A)

**Thesis:** "The Commission Brief" — treat the agent's commission as the opening argument, not a feature list.

**Color strategy:** Navy (#0B1F4D) drenched hero; white body committed; gold (#F7C11F) as structural accent (commission figures, eyebrow, rule separator). Zero gradients — the F-09 rule.

**Typography:** Geist 800 throughout all landing text. Geist Mono for peso figures. No Newsreader (approved revision per Phase 8.5A).

**Structural thread:** 8-stage PH pipeline rail as visual anchor running across hero and reappearing in tab content.

**Signature device:** Command Center card — not a generic "dashboard in a box" screenshot, but a live-data-styled priority list with real Filipino names and PH deal context.

---

## Sections Built

### 1. Navigation
- SVG logo mark: house silhouette + gold windows + gold checkmark, inside blue (#1E40AF) rounded-square container
- "BrokerFlow" wordmark in white, Geist 800
- "Log in" link → `/auth/otp`
- Mobile: hamburger menu (static, no JS menu needed on a one-page landing)

### 2. Hero
- Eyebrow: "YOUR TAKE-HOME · DMCI WIND RESIDENCES 9D" — uppercase, tracked, gold 85% opacity
- Commission figure: ₱155,000 — Geist Mono 800, gold, 5.5rem clamp
- Calc note: ₱3,100,000 unit × 5% dev rate — Geist Mono 500, muted white
- Gold rule separator (40px wide, 2px, manual — not an hr)
- h1: "Every deal moves. Nothing gets lost." — Geist 800, white, 3.25rem clamp
- Sub: "BrokerFlow gives Philippine real estate agents a pipeline, document tracker, and commission calculator — in one tool, on one device."
- CTA: "Join the beta — free →" → `/auth/otp`
- 8-stage pipeline rail with colored dots + abbreviated labels (NEW LEAD → TURNED OVER)

### 3. Feature Tabs
Section heading: "Every tool you actually need." Four tabs: Pipeline, Command Center, Documents, Commission.

**Pipeline tab:**  
- h3: "15 active deals. All in view."  
- Copy: "15 deals across SMDC, DMCI, Megaworld, Ayala Land, and Filinvest — draggable, filterable, always current."  
- 3 bullets: Developer filter, Stage drag-and-drop, Overdue follow-up surfacing

**Command Center tab:**  
- h3: "Three deals need you today."  
- Copy about morning surfacing, log/snooze/tap-through  
- 3 bullets: Stale deals auto-surface, log or snooze in one tap, push notification at 8 AM  
- TODAY'S PRIORITIES card: Ben Aguilar / Cora Mendoza / Maria Santos with real PH deal context

**Documents tab:**  
- h3: "Know what's missing before the bank asks."  
- Copy about financing-type matched checklists  
- 3 bullets: auto-match, BIR CWT/TIN/Pag-IBIG included, expiry alerts  
- DOCUMENT TRACKER card: 6 PH docs with Received/Requested/Not Requested status chips

**Commission tab:**  
- h3: "Your number. Not the developer's."  
- Copy about private calculation  
- 3 bullets: 5% dev rate, CWT/VAT deductions, PDF export for tax filing  
- COMMISSION CALCULATOR card: ₱3,100,000 → 5% → ₱155,000 net with deduction breakdown

### 4. CTA
- Heading: "Every deal moves. Nothing gets lost." (echoes hero)
- Sub: "Free during beta. Pricing announced before launch."
- CTA: "Join the beta — free" → `/auth/otp`
- Navy with grid overlay (sanctioned F-09 exception — the one deliberate texture)

### 5. Footer
- SVG logo mark + "BrokerFlow" wordmark
- "© 2026 BrokerFlow. All rights reserved."
- Privacy Policy → `/privacy`, Terms of Service → `/terms`

---

## Quality Fixes Applied

### WCAG 2.1 AA Contrast
All values verified against WCAG AA thresholds (4.5:1 small text, 3:1 large text):

| Element | Before | After | Ratio |
|---------|--------|-------|-------|
| Eyebrow text (gold on navy) | `rgba(247,193,31,0.5)` ~3.4:1 ❌ | `rgba(247,193,31,0.85)` ~7.1:1 ✅ | |
| Hero sub text (white on navy) | `rgba(255,255,255,0.52)` | `rgba(255,255,255,0.72)` ~9.2:1 ✅ | |
| Calc note (white on navy) | `rgba(255,255,255,0.3)` | `rgba(255,255,255,0.45)` | |
| Stage rail inactive labels | `rgba(255,255,255,0.3)` ~2.69:1 ❌ | `rgba(255,255,255,0.65)` ~7.8:1 ✅ | |
| Nav log in link | `rgba(255,255,255,0.55)` | `rgba(255,255,255,0.72)` | |

### F-08 — Touch hover fix
```css
/* Before: bare hover fires on mobile long-press */
.bf-tab-btn:hover { color: #333; }

/* After: pointer-fine only */
@media (pointer: fine) { .bf-tab-btn:hover { color: #333; } }
```

### Touch targets
- Nav "Log in" link: `min-height: 44px; display: inline-flex; align-items: center`
- Tab buttons: `min-height: 44px`
- CTA buttons: `min-height: 48px` (already had this)

### Server/client split for metadata
`page.tsx` was `"use client"` — Next.js cannot export `metadata` from client components. Fixed:
- `page.tsx` → server component, exports `Metadata`
- `_landing-page.tsx` → `"use client"` with all interactive code

### Removed duplicate CTA grid overlay
`::before` pseudo-element already handled the grid; removed a redundant `<div aria-hidden="true">` that was rendering identically.

### `text-wrap: balance`
Added to `.bf-hero-h1`, `.bf-tabs-h2`, `.bf-tab-h3`, `.bf-cta-h2` for stable line breaks at all viewport sizes.

---

## Logo Mark
No SVG logo existed in `public/`. Created inline `LogoMark` SVG component:

```tsx
function LogoMark({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M10 2L18 8.5V17H12.5V12.5H7.5V17H2V8.5L10 2Z" fill="rgba(255,255,255,0.95)"/>
      <rect x="3" y="11" width="3.5" height="3" rx="0.4" fill="#F7C11F" />
      <rect x="13.5" y="11" width="3.5" height="3" rx="0.4" fill="#F7C11F" />
      <path d="M5 9 L9.5 13.5 L16.5 4.5" stroke="#F7C11F" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}
```

Used in nav (`size={18}`) and footer (`size={14}`), inside `.bf-nav-mark` / `.bf-footer-mark` — a blue (#1E40AF) rounded-square container matching the brand container established in Phase 8.

---

## SEO Metadata

```tsx
export const metadata: Metadata = {
  title: "BrokerFlow — Pipeline & Commission Tool for PH Real Estate Agents",
  description: "Track leads, manage documents, and calculate commissions across SMDC, DMCI, Megaworld, Ayala Land, and Filinvest deals. Built for independent Philippine real estate agents. Free during beta.",
  openGraph: { locale: "en_PH", type: "website", siteName: "BrokerFlow", ... },
  twitter: { card: "summary", ... },
  alternates: { canonical: "/" },
};
```

---

## Reduced-Motion
Landing entry animations (`lp-fade-in`, `lp-fade-in-delay`, `lp-slide-up`) already covered in `globals.css`:

```css
@media (prefers-reduced-motion: reduce) {
  .lp-fade-in, .lp-fade-in-delay, .lp-slide-up {
    animation: none !important;
    opacity: 1 !important;
  }
}
```

---

## Browser Verification

| Check | Status |
|-------|--------|
| Desktop 1280×800 — hero layout | ✅ Two-column, commission figure left, Command Center right |
| Desktop — tab switching (all 4 tabs) | ✅ All tabs render correct content |
| Mobile 375×812 — hero layout | ✅ Single column, stage rail at full width |
| Mobile — no horizontal overflow | ✅ `scrollWidth === viewWidth === 375` |
| Console errors (all) | ✅ Zero |
| Network (fonts, assets) | ✅ All 200 OK, woff2 fonts loaded |
| Link destinations | ✅ All CTAs → `/auth/otp`, footer → `/privacy` + `/terms` |
| Page title (metadata) | ✅ "BrokerFlow — Pipeline & Commission Tool for PH Real Estate Agents" |
| Production build | ✅ `next build` clean, 46 routes, zero errors |
| TypeScript | ✅ `tsc --noEmit` clean |

---

## Files Changed

| File | Change |
|------|--------|
| `src/app/page.tsx` | Converted from `"use client"` monolith to thin server component with metadata export |
| `src/app/_landing-page.tsx` | New — full client component with all landing page code, CSS, and LogoMark SVG |

---

## What Phase 8.5B Did Not Touch

- All authenticated product workflows (`/dashboard/*`)
- Database schema, migrations, or RLS policies
- API route logic
- Commission calculation order (`commission.ts`)
- Global design system tokens (`globals.css`)
- Any other page (`/privacy`, `/terms`, `/auth/*`, `/checkout/*`)
