# Phase 8.5A — Landing Page Design Brief

**APPROVAL STATUS: APPROVED**

**Date:** 2026-07-16  
**Author:** Claude (Sonnet 4.6), guided by `impeccable shape`  
**Scope:** Design brief only. No implementation. No changes to the authenticated product.  
**Next phase:** 8.5B — implementation of this brief.

---

## Discovery Summary

**Rounds conducted:** 2  
**Direction probes:** 3 (A · Deal Desk, B · Gold Ledger, C · Morning Brief)  
**Selected direction:** Blend A + B  
**Keeper element confirmed:** Command Center / priorities list as hero visual

**Key answers from discovery:**

| Question | Answer |
|---|---|
| Pricing / CTA | Free during beta — subtle, not screaming. CTA says "free." No pricing section. |
| Lead promise | "Every deal moves. Nothing gets lost." |
| Visual boldness | "Surprise me — push past what I'd expect" |
| Screenshots | Fresh Phase 8 captures taken this session |
| Direction | Blend A + B: commission-first hero, navy field, Command Center as product visual, stage rail as structural system |
| Non-negotiable element | The Command Center / priorities list shown as the hero product view |

---

## 1. Final Creative Thesis

**The Commission Brief**

Every morning, a Philippine real estate agent has one question before the first site visit: *What needs to happen today so I get paid?*

BrokerFlow answers it in one screen — the Command Center. Three deals. Three next actions. Due times. One tap to log, one tap to snooze.

The landing page opens on that moment: the financial output (₱155,000 take-home) stated first, then the tool that produces it — the Command Center showing today's live priorities in a deep navy field. Below the hero, the page unfolds the system: the 8-stage PH sales pipeline, document tracking, and commission calculation, each shown with real product interfaces and real Philippine context.

No floating dashboard in a glowing rectangle. No feature card grid. No generic "Close more deals" headline. The first thing a visitor reads is a peso amount. The first thing they see is the product working.

---

## 2. Primary Audience and State of Mind

**Who:** Independent Philippine real estate agent, 25–45. Selling across 3–8 developer projects (SMDC, DMCI, Megaworld, Ayala Land, Filinvest, Suntrust, Robinsons, etc.). Managing 5–30 active leads. No admin support. No dedicated CRM. Currently running deals from Viber group chats, a shared Google Sheet, and a physical notebook.

**How they arrive:** Search ("real estate CRM Philippines", "pipeline tool for agents"), peer referral in a Facebook agents' group, or a broker sharing the link.

**State of mind when they land:** Skeptical but actively looking. They've seen apps that were built for enterprise teams or American markets. They want something that understands their process: developers, reservation fees, CTS signing, Pag-IBIG loans, BIR CWT. They're on a phone. They have three site visits today and 12 follow-ups overdue.

**What they need to believe within 10 seconds:** This was built for how I actually work, not adapted from a generic CRM.

---

## 3. Primary Conversion Action

**"Join the beta — free"** → `/auth/otp`

One CTA throughout. The beta framing is honest and reduces friction. No pricing section, no plan comparison, no checkout. The word "free" appears in the CTA button label and once in a contextual note ("Free during beta. Pricing announced before launch."). It is not the headline, not the hero's primary claim, not a badge. The product earns the click on its own merits.

---

## 4. Product Promise

> Every deal moves. Nothing gets lost.

This is the page's emotional and operational promise — stated once in the hero, never repeated verbatim. It grounds every section: the pipeline ensures deals move, the Command Center ensures nothing gets lost, documents catch the gaps that delay closings, commission shows what "moving" is worth.

Secondary working phrase (used in copy, not as a headline): *Built for one hand, between site visits.*

---

## 5. Winning Visual Direction

**Blend A + B: Commission Brief**

- Navy hero field (deep, below `#1E40AF` — closer to `#0B1F4D`) dominates the above-the-fold
- Commission figure (₱155,000) appears in the hero as the opening financial statement — not the headline but the proof that precedes it
- Command Center (priorities list) is the primary product visual inside the hero: three real deals, real PH names, real developers, Log / Snooze actions visible
- The 8-stage PH sales rail is the structural thread connecting the hero to the body sections
- Below the hero fold: white sections carry product proof (pipeline board, document tracker, commission calculator)
- Gold (`#F7C11F`) functions as a structural accent throughout — commission amounts, stage milestone, the "Turned Over" state — not as decoration and not as a button fill

**What makes this unmistakably BrokerFlow:**
- The 8-stage PH sales vocabulary (not "opportunities" or "leads pipeline" — *reservation fee paid*, *CTS signed*, *turned over*)
- Real Filipino names: Cora Mendoza, Ben Aguilar, Luz Villanueva, Maria Santos
- Real PH developer names on every deal card
- ₱ peso amounts in monospace where they appear as data
- The Command Center — a feature no generic CRM has — as the hero's centerpiece

**Dual slop test:**
1. *Could another CRM use this page after changing its logo and accent color?* No — the 8 PH stages, the peso amounts, the developer names, and the Command Center are BrokerFlow-specific.
2. *Could a competitor describe its page using the same design sentence?* No — "navy hero opening with a commission figure, then showing a morning-priority list for PH real estate agents" describes only one product.

---

## 6. Scene Sentence

A Philippine real estate agent in a bright SMDC sales gallery — phone in one hand, cup of coffee in the other — opens BrokerFlow at 8:15 AM before the first site visit. Three deals need attention. One is today's 10 AM. She logs last night's call on the second, snoozes the third two days. She knows what she's earning on all of them before she walks out the door.

*Ambient: bright overhead lighting, noisy showroom environment, one bar of mobile data. This forces: light-readable surfaces inside the product, navy hero that pops against the browser chrome, no reliance on subtle hover states.*

---

## 7. Color Strategy

**Hero: Drenched (above-the-fold only)**  
Background: `#0B1F4D` (deeper than brand navy — avoids confusion with the app's sidebar navy `#1E40AF`)  
Grid overlay: `rgba(255,255,255,0.025)` at 40px — present but invisible until you look for it

**Body: Committed**  
White sections (`#FFFFFF` / `#FAFBFC`) carry product proof. Navy returns once as a full-bleed section break before the final CTA. Gold appears as: commission amounts, the Turned Over stage dot highlight, and one structural rule in the hero.

**Gold role (landing page only — expanded from product system):**  
On the landing page brand surface, gold (`#F7C11F`) functions as:
- The ₱155,000 hero commission figure (large, monospace)
- The Turned Over stage dot (the milestone the agent is working toward)
- One horizontal rule in the hero (2px, 48px wide) separating the commission from the headline
- Numbers in the "what BrokerFlow tracks" stat strip

Gold is NOT used as: button fills, background washes, section headings, or decorative pills. It earns its appearances by appearing only on things with monetary or milestone meaning.

**Color commitment:** Navy `#0B1F4D` owns the hero entirely. No gradients (F-09 rule applies here too). No purple. No teal. No amber other than gold. The old hero's `#1a0533 → #0d0b2e` violet gradient is gone.

---

## 8. Typography Direction

**Fonts (approved revision — owner feedback: serif/sans mix felt disjointed):**
- `Geist` — all text throughout: nav, headlines, subheads, body, labels, CTA buttons, feature sections. No Newsreader on the landing page. Hierarchy achieved through weight (800 for hero h1, 700 for section heads, 400 for body) and size, not font family switching.
- `Geist Mono` — peso amounts wherever they appear as data (₱155,000, ₱55.8M, ₱3,100,000)

**Scale and hierarchy:**
- Hero headline: `clamp(32px, 4.5vw, 48px)` Geist 800, `letter-spacing: -1px`, `line-height: 1.1`
- Commission figure: `clamp(48px, 7vw, 68px)` Geist Mono 800, gold, `letter-spacing: -2px`. Largest type on the page.
- Section headings: `clamp(22px, 3vw, 32px)` Geist 800
- Tab headings: `clamp(20px, 2.5vw, 26px)` Geist 800
- Body: `14–15px` Geist 400, `line-height: 1.65`, max 65ch
- Labels / nav: `12–13px` Geist 500–600
- Stage labels: `8–9px` Geist 700, uppercase, `letter-spacing: 0.07em`

**Font loading:** `next/font/google` self-hosts both families at build time. No external CDN requests.

---

## 9. Signature Visual Device

**The Command Center as the hero product window.**

The follow-up priorities list — three deals, each with a name, developer, stage, next action, due state, and Log / Snooze controls — appears as a white card floating in the navy hero field. It is not a mockup, not a stylized illustration, not a screenshot with a glowing border. It is a faithful, high-fidelity representation of the actual product interface, rendered in real design tokens, populated with real PH data.

Why this works:
- The Command Center is BrokerFlow's most distinctive feature — no generic CRM has it
- It shows *operational reality* (three deals need attention today) not a curated, empty "no data yet" state
- It communicates the promise ("nothing gets lost") by showing the exact mechanism that prevents loss
- It validates the product's mobile-first claim — the priorities list is thumb-sized, readable, actionable

Secondary device: **The 8-stage rail** appears in the hero (below the Command Center card) as a horizontal dot-and-label strip — gray → blue → indigo → violet → purple → orange → yellow → green. Gold `#F7C11F` highlights the Turned Over dot. This is the page's skeletal backbone: it represents the process BrokerFlow manages end-to-end.

---

## 10. Page Narrative and Section Order

```
HERO
  ↓ Commission statement (₱155,000) 
  ↓ Headline: "Every deal moves. Nothing gets lost."
  ↓ Sub: "BrokerFlow gives PH real estate agents a pipeline, document tracker, 
          and commission calculator — in one tool, on one device."
  ↓ CTA: "Join the beta — free"
  ↓ Command Center product card (3 live priorities)
  ↓ 8-stage rail strip

FEATURE TABS SECTION (white)
  ↓ Section heading: "Every tool you actually need."
  ↓ Four clickable tabs: Pipeline · Command Center · Documents · Commission
  ↓ Each tab shows: short copy left (heading + 2–3 sentence body, no bullet wall) 
                    + product UI preview right
  ↓ Pipeline tab: board (4 cols, real PH cards) + summary strip — copy is 3 lines, no bullets
  ↓ Command Center tab: priority list (3 rows, real names) + 3 bullets
  ↓ Documents tab: checklist (1/6 received, PH doc names) + 3 bullets
  ↓ Commission tab: calculator (₱3.1M → ₱155,000) + 3 bullets
  ↓ No scrolling between features — tab switch replaces content in place

CTA SECTION (navy #0B1F4D)
  ↓ Repeat of the promise, short form
  ↓ Single CTA: "Join the beta — free"
  ↓ "Free during beta. Pricing announced before launch."

FOOTER
  ↓ Logo + wordmark (navy background)
  ↓ Privacy · Terms
  ↓ © BrokerFlow
```

**What is NOT on this page:**
- Pricing section (product is free during beta — no stale ₱199/₱499 plans)
- Testimonials (none available; no fabricated social proof)
- Feature card grid (icon + heading + text repeated 6 times)
- "How it works" numbered steps
- FAQ section
- Video
- Screenshot carousel / slider
- Separate scrolling sections for Pipeline / Documents / Commission (replaced by tabs)

---

## 11. Hero Composition

**Spatial layout (desktop, 1280px):**

```
┌──────────────────────────────────────────────────────────────────┐
│  [BrokerFlow logo]                      [Join the beta — free]   │  Nav: 56px
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ₱155,000                    ┌─────────────────────────────┐    │
│  [gold, mono, 72px]          │ Today's Priorities    [8]   │    │
│                              │─────────────────────────────│    │
│  Every deal moves.           │ ● Ben Aguilar · Tivoli 6A   │    │
│  Nothing gets lost.          │   Megaworld · Follow-up 3d  │    │
│  [Newsreader, 48px]          │   [Log action] [Snooze 2d]  │    │
│                              │─────────────────────────────│    │
│  BrokerFlow gives PH…        │ ● Cora Mendoza · Wind 9D    │    │
│  [Geist, 15px, 45ch]         │   DMCI · Site visit 10 AM   │    │
│                              │   [Log action] [Snooze 2d]  │    │
│  [Join the beta — free]      │─────────────────────────────│    │
│  [button, Geist 600]         │ ● Maria Santos · Shore 12B  │    │
│                              │   SMDC · 3 docs missing     │    │
│  ────────────────────────    │   [Log action] [Snooze 2d]  │    │
│  8-stage rail (dots)         └─────────────────────────────┘    │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

**Left column** (40% width): Commission figure → headline → subtext → CTA → stage rail  
**Right column** (52% width, offset down): Command Center card, white on navy, 12px radius, hairline border `rgba(255,255,255,0.1)`, subtle shadow  
**Background**: `#0B1F4D` with 40px grid overlay at 0.025 opacity  
**No gradient, no blur, no glassmorphism**

**Mobile (<768px):**  
Single column. Commission figure at top. Headline. Sub. CTA. Command Center card below (full width, 3 priority rows). Stage rail below that, horizontal scroll if needed.

---

## 12. Product-Proof Strategy

**One strong composition per section, not multiple weak screenshots.**

| Section | Product view | Key data shown |
|---|---|---|
| Hero | Command Center (priorities list) | Ben Aguilar · Megaworld, Cora Mendoza · DMCI, Maria Santos · SMDC |
| Pipeline | Pipeline board, 4 columns visible | 12 Active · ₱55.8M · 10 Follow-up |
| Documents | Document tracker, 1 deal | 1/6 received · Birth Certificate, Proof of Income, TIN, Gov't ID |
| Commission | Commission calculator | ₱3,100,000 → 5% → ₱155,000 take-home |

**Data rules:**
- Every number must be derivable from actual app state (no inflated "10,000 agents" claims)
- Developer names must be real Philippine developers (SMDC, DMCI, Megaworld, Ayala Land, Filinvest, Suntrust)
- Filipino names throughout (not John Smith / Jane Doe)
- Peso sign (₱) always present on monetary values
- Stage labels use the product's exact vocabulary (not "closed" — *turned over*; not "lead" — *new lead*)

**Photography:** None. The product is the imagery. No condo skylines, no handshakes, no agents on phones.

---

## 13. Interaction and Motion Direction

**Principle:** One purposeful entrance sequence in the hero. Not fade-on-scroll everywhere.

**Hero entrance (on page load):**
1. Navy background: instant
2. Commission figure and left column: fade up 20px, 400ms, `ease-out-quart`, delay 0ms
3. Command Center card: fade in + subtle scale from 0.97→1, 350ms, delay 120ms
4. Stage rail: fade in, 300ms, delay 280ms

**Body sections:** No entrance animations. Content is always visible (never gated on scroll-triggered class). If scroll-based reveals are added in 8.5B, they must follow the Phase 2 rule: reveal enhances already-visible content, never gates it.

**Reduced motion:** All animations collapse to instant state under `prefers-reduced-motion: reduce`. No intermediate states, no partial reveals.

**Hover states:**
- CTA button: `pointer-fine:hover:` only (F-08 rule), subtle brightness increase
- Nav links: `pointer-fine:hover:color` shift
- Command Center rows: no hover states (it's a product view, not an interactive marketing element)

**No carousel, no auto-play, no parallax, no scroll-jacking.**

---

## 14. Mobile Adaptation

**Layout breakpoints (aligned with Phase 2/8 system):**
- `≥1024px`: two-column hero, full pipeline board visible
- `<1024px`: single-column hero, pipeline board scrolls horizontally
- `<768px`: mobile layout; stage rail scrolls horizontally; nav collapses to hamburger

**Touch targets:**
- CTA button: `min-height: 48px` (above the 44px product floor — this is marketing, benefit of extra size)
- Nav hamburger: `44×44px`
- All links: `min-height: 44px`

**Mobile hero:** Commission figure at `48px` (smaller than desktop 72px but still dominant). Command Center card at full width with 3 priority rows visible. Stage rail horizontally scrollable, no JS required.

**Performance:** No image assets in the hero (all CSS + product-truth HTML). Below the hero, product section images are `loading="lazy"`. Target: LCP < 2.5s on a 4G Philippine mobile connection.

---

## 15. Copy Requirements

**Nav:** BrokerFlow [logo] — [Login] — [Join the beta — free]  
*(No Features / How it works / Pricing links — the page is a single narrative scroll)*

**Hero:**
- Commission label: `Your take-home · DMCI Wind Residences 9D`
- Commission figure: `₱155,000`
- Calculation: `Unit ₱3,100,000 × 5% dev rate`
- Headline: `Every deal moves. Nothing gets lost.`
- Sub: `BrokerFlow gives Philippine real estate agents a pipeline, document tracker, and commission calculator — in one tool, on one device.`
- CTA: `Join the beta — free`

**Pipeline section:**
- Heading: `See every deal. Know what's stale.`
- Sub: `15 deals across SMDC, DMCI, Megaworld, Ayala Land, and Filinvest — draggable, filterable, always current.`

**Documents section:**
- Heading: `Know what's missing before the bank asks.`
- Sub: `Each deal has a checklist matched to financing type — bank loan, Pag-IBIG, or in-house. Tap to cycle from Requested to Received. Never scramble for a document again.`

**Commission section:**
- Heading: `Your number, before you shake hands.`
- Sub: `Developer rate, co-broker split, BIR CWT, and VAT — factored in real time. Export a PDF for tax filing.`

**Final CTA section:**
- Headline: `Every deal moves. Nothing gets lost.`
- Sub: `Free during beta. Pricing announced before launch.`
- CTA: `Join the beta — free`

**Footer:** `© 2026 BrokerFlow` · Privacy Policy · Terms of Service

**Copy rules:**
- No "all-in-one platform" language
- No "close more deals" (generic)
- No "streamline your workflow" (corporate CRM)
- No fake testimonials
- No unsupported agent counts or revenue claims
- Philippine vocabulary throughout: site visit, reservation fee, CTS, Pag-IBIG, BIR CWT, turned over
- Peso symbol (₱) always present on amounts — never "PHP" prefix, never raw numbers

---

## 16. Asset Requirements

### Required captures (Phase 8 app, polished state):

| Asset | Screen | State | Dimensions |
|---|---|---|---|
| `command-center-desktop.png` | FollowUpDrawer | 3+ priorities visible, names/developers/stages showing | 520×360px |
| `pipeline-board-desktop.png` | `/dashboard/pipeline` | 4+ columns, 8+ cards, summary strip visible | 900×520px |
| `pipeline-mobile.png` | `/dashboard/pipeline` | 375px, 1–2 columns visible, follow-up badge showing | 375×700px |
| `deal-docs-desktop.png` | Deal detail → Docs tab | 1 deal, partial receipt state (1/6 received) | 720×420px |
| `commission-desktop.png` | Deal detail → Commission tab | ₱3.1M unit, 5% rate, ₱155,000 take-home visible | 720×420px |
| `logo.svg` | — | House+checkmark mark + wordmark | — |

**Data to use in all captures:**
- Deal: Cora Mendoza · Wind Residences 9D · DMCI · Site Visit Scheduled
- Commission: ₱3,100,000 → 5% → ₱155,000

**No colored placeholder rectangles where product imagery belongs.**  
**No stock photography.**  
**No generated illustrations.**

### Logo assets
- `public/logo.png` exists but renders at small sizes as "BF" text block — the SVG mark should be used for the landing page nav wordmark
- The actual logo SVG (house roofline + checkmark, gold window panes) should appear at 32px in the nav and 48px in the footer

---

## 17. Trust and Pricing Requirements

**Trust signals:**
- "Beta · Free access — pricing comes later" banner (already exists at top of authenticated app) — a smaller, quieter version appears in the hero badge
- No fake testimonials
- No fabricated user counts ("Join 10,000+ agents" — not verified, not present)
- Real product screenshots are the primary trust mechanism

**Pricing:**
- No pricing section on the page
- "Free during beta" appears in: hero CTA button label, final CTA section sub-text
- Single note: "Pricing announced before launch." — factual, not a pitch
- GCash acceptance: mentioned once in the final CTA section in a brief parenthetical if appropriate — but only if paid plans are relevant to convey; during beta, likely omit

---

## 18. Accessibility and Performance Constraints

**WCAG 2.1 AA:**
- Body text on white: `#5E5F6E` on `#FFFFFF` = 4.5:1+ ✓
- Hero body text on `#0B1F4D`: use `rgba(255,255,255,0.72)` minimum — verify ≥4.5:1
- Commission figure `#F7C11F` on `#0B1F4D`: verify ≥3:1 (large text minimum)
- CTA button: white text on `#1E40AF` — verify ≥4.5:1
- Stage rail labels on navy: `rgba(255,255,255,0.9)` for active, `rgba(255,255,255,0.4)` for inactive — inactive labels may fail; use `rgba(255,255,255,0.65)` minimum on a dark field

**Performance (Philippine mobile context):**
- No heavy CSS effects (no `backdrop-filter`, no `filter: blur()`) in the hero
- All product section images: `loading="lazy"` + `width`/`height` attributes to prevent layout shift
- Fonts: `next/font/google` self-hosted (no external CDN fetch)
- Hero: no images above the fold — pure CSS + product-truth HTML
- Target: CLS < 0.1, LCP < 2.5s on 4G, FID < 100ms

**Reduced motion:** Entire hero entrance sequence collapses to instant/opacity-only under `prefers-reduced-motion: reduce`

**Touch targets:** All interactive elements ≥44×44px per Phase 2 PRODUCT.md rule

---

## 19. Anti-Goals

This page must NOT:

- Use gradient text (`background-clip: text`) — hard ban, F-09
- Use glassmorphism anywhere — hard ban
- Show a floating dashboard inside a glowing rounded rectangle — the current hero's exact failure
- Use the old violet/purple gradient (`#1a0533 → #6C47FF`) — wrong brand color
- Show a generic left-copy/right-dashboard hero — closest risk; avoid by making the Command Center the primary visual, not a dashboard screenshot in a window
- Repeat an uppercase tracked eyebrow above every section heading — one deliberately used structural device maximum
- Use numbered section markers (01 / 02 / 03) as decoration
- Use icon + heading + paragraph cards in a grid (the current Features section's exact failure)
- Show fake testimonials or unverifiable agent counts
- Use "all-in-one platform" or "streamline your workflow" language
- Look like a generic CRM landing page that could belong to Pipedrive or Trello
- Look like a Philippine property listing site (no condo skylines)
- Look like an editorial-typographic SaaS (no Klim-influenced rules + display serif grid)
- Use cream, sand, or beige backgrounds — the `#FAFBFC` soft off-white is acceptable; anything warmer is not
- Use purple, cyan, amber, or teal as accent colors
- Imply BrokerFlow works for all markets — the page is unambiguously Philippine

---

## 20. AI-Slop Rejection Checklist

Before any section is implemented in Phase 8.5B, run this check:

- [ ] **Gradient text?** — If `background-clip: text` exists anywhere, remove it
- [ ] **Floating dashboard?** — If the Command Center card has a glow, gradient border, or `backdrop-filter`, remove those effects
- [ ] **Glassmorphism?** — If any element uses `backdrop-filter: blur()`, remove it
- [ ] **Hero metric template?** — If the hero shows Big Number + Small Label + Grid of Stats as the hero *design pattern* rather than the Commission as opening *statement*, rework it
- [ ] **Feature card grid?** — If features are shown as icon + heading + text repeated 6 times in a grid, redesign the section
- [ ] **Eyebrow on every section?** — If every section heading has a tiny uppercase label above it, remove all but one deliberately-chosen instance
- [ ] **Numbered sections?** — If 01 / 02 / 03 appear as section markers without a real sequential reason, remove them
- [ ] **Testimonials without real agents?** — If any quote appears that isn't from a verifiable user, remove it
- [ ] **"All-in-one platform"?** — If that phrase or a synonym appears in any headline or subhead, remove it
- [ ] **Generic developer names?** — If placeholder text says "ABC Developer" instead of SMDC/DMCI/Megaworld/Ayala, replace with real names
- [ ] **Violet gradient hero?** — If the old `#1a0533 → #0d0b2e` gradient appears, replace with `#0B1F4D` flat field
- [ ] **Pricing section?** — If ₱199/₱499 pricing cards appear, remove — product is free during beta
- [ ] **"Earn what you deserve" headline?** — The old hero headline. Remove if it appears in any form
- [ ] **Decorative pills everywhere?** — If every stat, label, and category has a pill/badge, reduce to functional pills only
- [ ] **Random motion on every section?** — If fade-in-on-scroll applies to every section equally, reduce to hero entrance only

---

## 21. Open Questions

These are genuinely unresolved and require owner decision before or during Phase 8.5B:

1. **Logo SVG:** `public/logo.png` exists but may not be crisp at nav scale. Is the actual mark SVG available, or should 8.5B create an inline SVG from the described logo (house roofline + checkmark + gold windows)?

2. **Beta banner:** The app shows a persistent "Beta · Free access — pricing comes later" strip at the top of every authenticated screen. Should the landing page also show this strip, or is the hero badge + CTA label sufficient?

3. **Mobile hero visual:** On narrow viewports (<480px), does the Command Center card show all 3 priority rows, or truncate to 2 with a "See all 8 →" indicator? Truncating keeps the page lighter; showing all 3 gives more product evidence.

4. **Stage rail interactivity:** The 8-stage rail in the hero — static display only (correct for a landing page), or does tapping a stage on mobile show a tooltip with a deal count or description? Recommend: static only in 8.5B, can revisit.

5. **The commission claim:** ₱155,000 is a real computed figure from the demo data (₱3.1M unit, 5% DMCI rate). It should remain real and derivable — not inflated. Confirm this figure is the right one to lead with, or pick a different deal's commission (e.g., the ₱9.5M Megaworld Trion Towers deal at 5% → ₱475,000 gross would be a more striking number).

---

## 22. Acceptance Criteria for Phase 8.5B

The implemented landing page is ready to ship when:

- [ ] Hero is full-width navy (`#0B1F4D`) with no gradient, no blur, no glassmorphism
- [ ] Commission figure (₱155,000 or confirmed alternative) appears in gold Geist Mono in the hero
- [ ] Newsreader headline "Every deal moves. Nothing gets lost." renders correctly in the hero
- [ ] Command Center card shows 3 priority rows with real Filipino names, real PH developer names, real stage labels, Log / Snooze controls visible
- [ ] 8-stage rail appears below the Command Center card with correct stage colors and "Turned Over" in gold
- [ ] Pipeline board section shows ≥4 columns of real deal cards with Filipino names and PH developers
- [ ] Document tracker section shows the real doc checklist UI with Philippine document names
- [ ] Commission section shows the real calculator with ₱3.1M → ₱155,000 output
- [ ] Final CTA section: navy background, single CTA, "Free during beta" note
- [ ] No pricing section anywhere on the page
- [ ] No gradient text anywhere
- [ ] No glassmorphism or backdrop-filter
- [ ] No icon+heading+text feature card grid
- [ ] CTA links to `/auth/otp`
- [ ] Mobile layout verified at 375px — single column, touch targets ≥44px
- [ ] Lighthouse score: LCP ≤ 2.5s, CLS ≤ 0.1, Performance ≥ 85
- [ ] WCAG AA contrast passes for all text/background pairs
- [ ] Reduced motion: all entrance animations collapse to instant/opacity under `prefers-reduced-motion`
- [ ] `tsc --noEmit` clean
- [ ] Zero console errors in production build
- [ ] Browser verified at 375px (mobile), 768px (tablet), 1280px (desktop)

---

*Brief written by Claude (Sonnet 4.6) on 2026-07-16 as Phase 8.5A of the BrokerFlow revamp.*  
*Next step: owner review and approval. Phase 8.5B begins only after APPROVAL STATUS is changed to APPROVED.*
