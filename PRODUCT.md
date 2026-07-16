# Product

## Register

product

## Users

Independent Philippine real estate agents working across multiple developers (SMDC, Ayala, DMCI, Robinsons, etc.). They manage 5–30 active leads at any time, work primarily from their phones, and split their day between site visits, client follow-ups, and chasing documents. They are not technical; they chose this over a spreadsheet because it's faster. Their context is field-first: loud co-working spaces, spotty mobile data, one thumb on the screen.

## Product Purpose

BrokerFlow is a mobile-first pipeline and operations tool for independent Philippine real estate agents. It replaces the scattered spreadsheet + group-chat system most agents use today. Success means: an agent opens the app in the morning, sees exactly who needs a follow-up, acts on it, and closes deals faster — without ever losing track of a document or a commission calculation.

Primary tasks per screen:
- **Pipeline:** move a deal forward, spot what's stale
- **Deal detail:** check document status, see the commission number
- **Inventory:** find an available unit to pitch to a buyer
- **Settings:** manage profile, invite a broker

## Brand Personality

Sharp · Reliable · Fast

BrokerFlow feels like a professional tool the agent can trust. It doesn't try to be friendly — it tries to be correct. Every screen is decisive. Like Linear: confident, minimal, high-information density without feeling cramped. The interface gets out of the way so the work can happen.

## References

- **Linear** — the specific things: tight information hierarchy, confident blue accent, no gradient-text or hero-metric theatrics, every interaction feels instant and intentional

## Anti-references

- **Salesforce / HubSpot** — dense, corporate, table-heavy. Feels like IT chose the software, not the user. Cold enterprise scaffolding with too many tabs, dropdowns, and CRM chrome.
- **Colorful Startup SaaS (2022–2024 cohort)** — gradient cards, hero metrics, icon+heading+text card grids, eyebrows above every section, amber/teal/purple gradients, glass cards, AI-generated SaaS scaffold.

## Design Principles

1. **Clarity over decoration.** Every element earns its place. If it doesn't help the agent take action faster, it shouldn't be there.
2. **Speed is a feature.** The UI should feel instant and direct. No loading spinners for perceived-instant actions. Optimistic updates. Transitions that are quick, not leisurely.
3. **Numbers are heroes.** Deal counts, days in stage, commission totals — these are the product. UI chrome steps back and lets data breathe.
4. **Responsive parity, not compromise.** The app is used on phones in the field and laptops at a desk — both are real workflows. Mobile layouts are purposeful, not shrunken; desktop layouts are spacious, not padded-out. Neither context gets a degraded experience.
5. **Trust through consistency.** Agents use this daily. Surprises are bugs. Patterns repeat, vocabulary stays stable, nothing moves unexpectedly.

## Accessibility & Inclusion

- Target: WCAG 2.1 AA
- Philippine mobile context: mix of Android and iOS devices, often lower-end hardware; prefer lightweight rendering over heavy CSS effects
- Touch targets ≥ 44×44px throughout
- No reliance on hover states for primary interactions (touch-first)
- Reduced motion: respect `prefers-reduced-motion` for all transitions
