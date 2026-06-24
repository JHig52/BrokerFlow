"use client";

import Link from "next/link";
import { useState } from "react";

/* ─── Minimal inline SVG icon helpers ─────────────────────────────────── */
const Icon = {
  Menu: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
    </svg>
  ),
  X: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  ChevronDown: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="6 9 12 15 18 9"/>
    </svg>
  ),
  Play: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <polygon points="5 3 19 12 5 21 5 3"/>
    </svg>
  ),
  ArrowRight: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
    </svg>
  ),
  Check: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  Pipeline: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
    </svg>
  ),
  Calculator: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="10" y2="10"/><line x1="12" y1="10" x2="14" y2="10"/><line x1="16" y1="10" x2="16" y2="10"/><line x1="8" y1="14" x2="10" y2="14"/><line x1="12" y1="14" x2="14" y2="14"/><line x1="16" y1="14" x2="16" y2="18"/><line x1="8" y1="18" x2="10" y2="18"/><line x1="12" y1="18" x2="14" y2="18"/>
    </svg>
  ),
  FileText: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
    </svg>
  ),
  Bell: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>
    </svg>
  ),
  Package: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="16.5" y1="9.4" x2="7.5" y2="4.21"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>
    </svg>
  ),
  Users: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  Phone: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 2.22h3.06a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9.91a16 16 0 0 0 6.06 6.06l.91-.91a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
    </svg>
  ),
  Mail: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
    </svg>
  ),
  MapPin: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
    </svg>
  ),
  Star: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
    </svg>
  ),
  Globe: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
    </svg>
  ),
};

/* ─── Design token shorthands ──────────────────────────────────────────── */
const ds = {
  bg:          "var(--ds-bg)",
  bgSoft:      "var(--ds-bg-soft)",
  bgMedium:    "var(--ds-bg-medium)",
  bgStrong:    "var(--ds-bg-strong)",
  brand:       "var(--ds-brand)",
  brandStrong: "var(--ds-brand-strong)",
  brandSoft:   "var(--ds-brand-soft)",
  brandSofter: "var(--ds-brand-softer)",
  brandMedium: "var(--ds-brand-medium)",
  heading:     "var(--ds-text-heading)",
  body:        "var(--ds-text-body)",
  subtle:      "var(--ds-text-subtle)",
  textBrand:   "var(--ds-text-brand)",
  white:       "#FFFFFF",
  border:      "var(--ds-border)",
  borderMed:   "var(--ds-border-medium)",
  borderDark:  "var(--ds-border-dark)",
  shadowXs:    "var(--shadow-xs)",
  shadowSm:    "var(--shadow-sm)",
  shadowMd:    "var(--shadow-md)",
  shadowLg:    "var(--shadow-lg)",
  rBase:       "12px",
  rDefault:    "8px",
  rSm:         "4px",
  rFull:       "9999px",
};

/* ─── Button base styles ───────────────────────────────────────────────── */
const btnBrand = {
  display: "inline-flex",
  alignItems: "center",
  gap: "8px",
  padding: "10px 24px",
  background: `linear-gradient(180deg, ${ds.brand} 0%, ${ds.brandStrong} 100%)`,
  color: ds.white,
  border: "1px solid transparent",
  borderRadius: ds.rDefault,
  fontSize: "14px",
  fontWeight: "600",
  cursor: "pointer",
  textDecoration: "none",
  whiteSpace: "nowrap" as const,
  boxShadow: `var(--shadow-xs), inset var(--color-1-400) 0 6px 0px -5px, var(--color-1-700) 0 4px 10px -5px`,
  transition: "all 0.15s ease",
} as const;

const btnSecondary = {
  display: "inline-flex",
  alignItems: "center",
  gap: "8px",
  padding: "10px 24px",
  background: ds.bg,
  color: ds.heading,
  border: `1px solid ${ds.borderMed}`,
  borderRadius: ds.rDefault,
  fontSize: "14px",
  fontWeight: "600",
  cursor: "pointer",
  textDecoration: "none",
  whiteSpace: "nowrap" as const,
  boxShadow: `var(--shadow-xs), inset var(--color-1-400) 0 6px 0px -5px, var(--color-1-700) 0 4px 10px -5px`,
  transition: "all 0.15s ease",
} as const;

/* ─── Nav links ────────────────────────────────────────────────────────── */
const navLinks = [
  { label: "Features",     href: "#features" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Pricing",      href: "#pricing" },
];

/* ─── Feature items ────────────────────────────────────────────────────── */
const featuresLeft = [
  {
    icon: <Icon.Pipeline />,
    title: "Pipeline Board",
    body: "See every deal across 8 stages at a glance. Drag cards between columns and know exactly what's stale.",
    color: ds.brandSofter,
    border: ds.brandMedium,
  },
  {
    icon: <Icon.Calculator />,
    title: "Commission Calculator",
    body: "Know your take instantly with proper CWT and VAT computation. Export a PDF for tax time.",
    color: "#F0FDF4",
    border: "#BBF7D0",
  },
  {
    icon: <Icon.FileText />,
    title: "Document Tracker",
    body: "Per-deal checklist for bank loan, Pag-IBIG, and in-house financing. Status chips cycle from Requested to Received.",
    color: "#FFFBEB",
    border: "#FDE68A",
  },
];

const featuresRight = [
  {
    icon: <Icon.Bell />,
    title: "Follow-up Reminders",
    body: "Daily alerts for stale deals so nothing falls through the cracks. Snooze or log a quick action.",
    color: "#FFF1F2",
    border: "#FECDD3",
  },
  {
    icon: <Icon.Package />,
    title: "Developer Inventory",
    body: "Browse and share available units across your developer portfolio. Mark items as team-visible.",
    color: "#F0F9FF",
    border: "#BAE6FD",
  },
  {
    icon: <Icon.Users />,
    title: "Team & Broker Tools",
    body: "Brokers get read-only visibility of agent pipelines, deal counts, and commission totals.",
    color: ds.brandSofter,
    border: ds.brandMedium,
  },
];

/* ─── How it works columns ─────────────────────────────────────────────── */
const howItWorksColumns = [
  {
    label: "Add a Deal",
    icon: <Icon.Pipeline />,
    items: [
      "Enter buyer name and property details",
      "Link to a developer project and unit",
      "Set your commission rate and unit price",
      "Record the reservation fee paid date",
      "Log your first interaction",
    ],
  },
  {
    label: "Track Documents",
    icon: <Icon.FileText />,
    items: [
      "Get a checklist matched to financing type",
      "Cycle each doc through status chips",
      "See overall progress at a glance",
      "Set reminders for expiring documents",
      "Share doc status with your broker",
    ],
  },
  {
    label: "Get Paid",
    icon: <Icon.Calculator />,
    items: [
      "Calculator auto-runs co-broker split",
      "CWT and VAT computed accurately",
      "Export a PDF for tax filing",
      "Mark the deal as turned over",
      "Celebrate your commission 🎉",
    ],
  },
];

/* ─── Metrics ───────────────────────────────────────────────────────────── */
const metrics = [
  { value: "500+",  label: "Active\nAgents" },
  { value: "₱2.4B", label: "Deals\nTracked" },
  { value: "98%",   label: "Commission\nAccuracy" },
  { value: "4.9★",  label: "Agent\nRating" },
];

/* ─── Pricing plans ─────────────────────────────────────────────────────── */
const plans = [
  {
    name: "Per Deal",
    desc: "Pay only when you close.",
    price: "₱199",
    suffix: "/deal",
    cta: "Get started free",
    ctaHref: "/auth/otp",
    highlighted: false,
    features: [
      "Commission calculator",
      "Pipeline board access",
      "Document tracker",
      "Basic follow-up alerts",
      "Single agent account",
      "PDF export",
    ],
  },
  {
    name: "Solo Monthly",
    desc: "Everything you need, unlimited.",
    price: "₱499",
    suffix: "/month",
    cta: "Start free trial",
    ctaHref: "/checkout",
    highlighted: true,
    badge: "Recommended",
    features: [
      "Unlimited deals",
      "Commission calculator + PDF",
      "Full pipeline board",
      "Document tracker + follow-ups",
      "Developer inventory access",
      "Team & broker link",
      "Priority support",
    ],
  },
];

/* ─── Footer sitemap ────────────────────────────────────────────────────── */
const sitemapColumns = [
  {
    heading: "Product",
    links: ["Pipeline", "Commissions", "Inventory", "Documents", "Reminders"],
  },
  {
    heading: "Company",
    links: ["About", "Blog", "Careers", "Press"],
  },
  {
    heading: "Resources",
    links: ["Help Center", "API Docs", "Status", "Changelog"],
  },
  {
    heading: "Legal",
    links: ["Privacy Policy", "Terms of Service", "Cookie Policy"],
  },
];

const contactItems = [
  { icon: <Icon.Phone />, label: "Sales & Support", value: "+63 917 BF-AGENT" },
  { icon: <Icon.Mail />,  label: "Email us",        value: "hello@brokerflow.ph" },
  { icon: <Icon.MapPin />,label: "Based in",        value: "Metro Manila, PH" },
];

/* ═══════════════════════════════════════════════════════════════════════════
   PAGE
══════════════════════════════════════════════════════════════════════════════ */
export default function Home() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div style={{ fontFamily: "'Lato', 'Inter', system-ui, sans-serif", background: ds.bg, color: ds.heading }}>

      {/* ══════════════════════════════════════════════════════
          NAVBAR — Double Bar
      ══════════════════════════════════════════════════════ */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 50,
          background: ds.bg,
          borderBottom: `1px solid ${ds.border}`,
          boxShadow: ds.shadowXs,
        }}
        role="banner"
      >
        {/* Top tier: brand + utilities */}
        <div
          style={{
            maxWidth: "1280px",
            margin: "0 auto",
            padding: "0 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            height: "56px",
            borderBottom: `1px solid ${ds.border}`,
          }}
        >
          {/* Brand */}
          <Link
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              textDecoration: "none",
              flexShrink: 0,
            }}
            aria-label="BrokerFlow home"
          >
            <span
              style={{
                width: "32px",
                height: "32px",
                borderRadius: ds.rDefault,
                background: `linear-gradient(135deg, ${ds.brand} 0%, ${ds.brandStrong} 100%)`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: ds.white,
                fontWeight: "700",
                fontSize: "13px",
                boxShadow: ds.shadowSm,
              }}
              aria-hidden="true"
            >
              BF
            </span>
            <span
              style={{
                fontSize: "15px",
                fontWeight: "700",
                color: ds.heading,
                letterSpacing: "-0.2px",
              }}
            >
              BrokerFlow
            </span>
          </Link>

          {/* Utilities: Log in + CTA */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Link
              href="/auth/otp"
              style={{
                fontSize: "14px",
                fontWeight: "500",
                color: ds.body,
                textDecoration: "none",
                padding: "6px 12px",
                borderRadius: ds.rDefault,
                transition: "color 0.15s",
              }}
            >
              Log in
            </Link>
            <Link href="/auth/otp" style={btnBrand}>
              Get started free
            </Link>

            {/* Mobile hamburger */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              style={{
                display: "none",
                padding: "8px",
                border: "none",
                background: "transparent",
                color: ds.body,
                cursor: "pointer",
                borderRadius: ds.rDefault,
              }}
              className="mobile-menu-btn"
            >
              {mobileOpen ? <Icon.X /> : <Icon.Menu />}
            </button>
          </div>
        </div>

        {/* Bottom tier: primary nav */}
        <nav
          aria-label="Primary navigation"
          style={{
            maxWidth: "1280px",
            margin: "0 auto",
            padding: "0 24px",
          }}
        >
          <ul
            style={{
              display: "flex",
              alignItems: "center",
              gap: "32px",
              listStyle: "none",
              margin: 0,
              padding: "12px 0",
            }}
            className="desktop-nav"
          >
            {navLinks.map((l) => (
              <li key={l.label}>
                <a
                  href={l.href}
                  style={{
                    fontSize: "14px",
                    fontWeight: "500",
                    color: ds.body,
                    textDecoration: "none",
                    transition: "color 0.15s",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = ds.textBrand)}
                  onMouseLeave={(e) => (e.currentTarget.style.color = ds.body)}
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>

          {/* Mobile nav panel */}
          {mobileOpen && (
            <div
              className="mobile-nav"
              style={{
                borderTop: `1px solid ${ds.border}`,
                paddingTop: "12px",
                paddingBottom: "16px",
              }}
            >
              <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "4px" }}>
                {navLinks.map((l) => (
                  <li key={l.label}>
                    <a
                      href={l.href}
                      onClick={() => setMobileOpen(false)}
                      style={{
                        display: "block",
                        fontSize: "15px",
                        fontWeight: "500",
                        color: ds.body,
                        textDecoration: "none",
                        padding: "10px 8px",
                        borderRadius: ds.rDefault,
                      }}
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
                <li style={{ marginTop: "8px" }}>
                  <Link href="/auth/otp" style={{ ...btnBrand, width: "100%", justifyContent: "center" }}>
                    Get started free
                  </Link>
                </li>
              </ul>
            </div>
          )}
        </nav>
      </header>

      {/* Responsive styles for navbar */}
      <style>{`
        @media (max-width: 768px) {
          .mobile-menu-btn { display: flex !important; }
          .desktop-nav { display: none !important; }
        }
        @media (min-width: 769px) {
          .mobile-nav { display: none !important; }
        }
      `}</style>

      {/* ══════════════════════════════════════════════════════
          HERO — Full-width with 24px outer frame
          navbarHeight ≈ 112px (56px top + 44px bottom + borders)
          heroPaddingTop = navbarHeight + 96px but hero is below
          sticky nav, so outer section just needs pt-0 and the
          24px frame handles the inset.
      ══════════════════════════════════════════════════════ */}
      <section
        aria-label="Hero"
        style={{
          minHeight: "calc(100vh - 112px)",
          padding: "24px",
          background: ds.bgSoft,
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Inner panel */}
        <div
          style={{
            flex: 1,
            borderRadius: "20px",
            position: "relative",
            overflow: "hidden",
            minHeight: "580px",
            background: "linear-gradient(135deg, #1a0533 0%, #0d0b2e 45%, #07142e 100%)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-end",
            boxShadow: ds.shadowLg,
          }}
        >
          {/* Decorative gradient mesh overlay */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              background: "radial-gradient(ellipse 80% 60% at 60% 20%, rgba(108,71,255,0.25) 0%, transparent 70%), radial-gradient(ellipse 50% 40% at 20% 80%, rgba(85,53,220,0.18) 0%, transparent 60%)",
              pointerEvents: "none",
            }}
          />

          {/* Subtle grid pattern */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage: "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
              backgroundSize: "48px 48px",
              pointerEvents: "none",
            }}
          />

          {/* Content */}
          <div
            style={{
              position: "relative",
              zIndex: 1,
              padding: "clamp(40px, 6vw, 80px) clamp(32px, 6vw, 80px) 64px",
            }}
          >
            {/* Announcement badge */}
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "5px 12px 5px 8px",
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.12)",
                borderRadius: ds.rFull,
                marginBottom: "32px",
              }}
            >
              <span
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "50%",
                  background: ds.brand,
                  boxShadow: `0 0 0 3px rgba(108,71,255,0.3)`,
                  display: "inline-block",
                  flexShrink: 0,
                }}
                aria-hidden="true"
              />
              <span style={{ fontSize: "12px", fontWeight: "500", color: "rgba(255,255,255,0.75)" }}>
                Now available for Philippine real estate agents
              </span>
            </div>

            {/* Headline */}
            <h1
              style={{
                fontSize: "clamp(36px, 6vw, 64px)",
                fontWeight: "700",
                color: ds.white,
                lineHeight: "1.05",
                letterSpacing: "-1.2px",
                margin: "0 0 24px",
                maxWidth: "640px",
              }}
            >
              Close more deals.{" "}
              <span
                style={{
                  background: `linear-gradient(135deg, #a78bff 0%, #7c5cff 100%)`,
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                Earn what you deserve.
              </span>
            </h1>

            {/* Lead paragraph */}
            <p
              style={{
                fontSize: "clamp(16px, 2vw, 20px)",
                fontWeight: "400",
                color: "rgba(255,255,255,0.72)",
                lineHeight: "1.6",
                margin: "0 0 36px",
                maxWidth: "560px",
              }}
            >
              BrokerFlow keeps your pipeline moving, calculates your commissions
              accurately, and tracks every document — so you can focus on selling.
            </p>

            {/* CTA row */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "12px",
                marginBottom: "64px",
              }}
              className="hero-ctas"
            >
              <Link
                href="/auth/otp"
                style={{
                  ...btnBrand,
                  padding: "12px 28px",
                  fontSize: "15px",
                }}
              >
                Get started free
              </Link>
              <Link
                href="#how-it-works"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "12px 28px",
                  background: "rgba(255,255,255,0.1)",
                  color: ds.white,
                  border: "1px solid rgba(255,255,255,0.15)",
                  borderRadius: ds.rDefault,
                  fontSize: "15px",
                  fontWeight: "600",
                  textDecoration: "none",
                  whiteSpace: "nowrap",
                  transition: "all 0.15s ease",
                }}
              >
                <Icon.Play />
                See how it works
              </Link>
            </div>

            {/* Metric row — hidden on mobile, shown on xl */}
            <div
              className="metric-row"
              style={{
                borderTop: "1px solid rgba(255,255,255,0.12)",
                paddingTop: "32px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  gap: "64px",
                  flexWrap: "wrap",
                }}
              >
                {metrics.map((m) => (
                  <div key={m.value} style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <span
                      style={{
                        fontSize: "clamp(24px, 3vw, 36px)",
                        fontWeight: "700",
                        color: ds.white,
                        lineHeight: "1",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {m.value}
                    </span>
                    <span
                      style={{
                        fontSize: "13px",
                        color: "rgba(255,255,255,0.55)",
                        lineHeight: "1.4",
                        whiteSpace: "pre-line",
                      }}
                    >
                      {m.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <style>{`
        @media (max-width: 768px) {
          .hero-ctas a { width: 100%; justify-content: center; }
          .metric-row { display: none !important; }
        }
      `}</style>

      {/* ══════════════════════════════════════════════════════
          FEATURES — Two-column feature list with CTA
      ══════════════════════════════════════════════════════ */}
      <section
        id="features"
        aria-labelledby="features-heading"
        style={{
          padding: "96px 24px",
          background: ds.bg,
        }}
      >
        <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
          {/* Section header */}
          <div style={{ textAlign: "center", marginBottom: "64px" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "13px",
                fontWeight: "600",
                color: ds.textBrand,
                letterSpacing: "0.04em",
                textTransform: "uppercase",
                marginBottom: "12px",
              }}
            >
              Everything you need
            </span>
            <h2
              id="features-heading"
              style={{
                fontSize: "clamp(28px, 4vw, 44px)",
                fontWeight: "700",
                color: ds.heading,
                lineHeight: "1.1",
                letterSpacing: "-0.5px",
                margin: "0 0 16px",
              }}
            >
              Built for how agents actually work
            </h2>
            <p
              style={{
                fontSize: "18px",
                color: ds.body,
                lineHeight: "1.6",
                maxWidth: "56ch",
                margin: "0 auto",
              }}
            >
              From the first call to the turned-over keys — BrokerFlow has every
              stage of your deal covered.
            </p>
          </div>

          {/* Two-column feature grid with vertical divider */}
          <div
            style={{
              display: "grid",
              gap: "0",
              position: "relative",
            }}
            className="features-grid"
          >
            {/* Left column */}
            <div style={{ display: "flex", flexDirection: "column", gap: "40px", padding: "0 48px 0 0" }} className="features-col-l">
              {featuresLeft.map((f) => (
                <FeatureItem key={f.title} {...f} />
              ))}
            </div>

            {/* Vertical divider (desktop only) */}
            <div
              className="features-divider-v"
              aria-hidden="true"
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                left: "50%",
                width: "1px",
                background: ds.border,
              }}
            />

            {/* Horizontal divider (mobile only) */}
            <div
              className="features-divider-h"
              aria-hidden="true"
              style={{
                display: "none",
                height: "1px",
                background: ds.border,
                margin: "40px 0",
              }}
            />

            {/* Right column */}
            <div style={{ display: "flex", flexDirection: "column", gap: "40px", padding: "0 0 0 48px" }} className="features-col-r">
              {featuresRight.map((f) => (
                <FeatureItem key={f.title} {...f} />
              ))}
            </div>
          </div>

          {/* CTA */}
          <div style={{ textAlign: "center", marginTop: "56px" }}>
            <Link
              href="/auth/otp"
              style={{
                ...btnBrand,
                padding: "12px 28px",
                fontSize: "15px",
              }}
            >
              Start for free <Icon.ArrowRight />
            </Link>
          </div>
        </div>
      </section>

      <style>{`
        .features-grid {
          grid-template-columns: 1fr 1fr;
        }
        .features-col-l { padding: 0 48px 0 0 !important; }
        .features-col-r { padding: 0 0 0 48px !important; }
        @media (max-width: 768px) {
          .features-grid { grid-template-columns: 1fr; }
          .features-col-l { padding: 0 !important; }
          .features-col-r { padding: 0 !important; }
          .features-divider-v { display: none !important; }
          .features-divider-h { display: block !important; }
        }
      `}</style>

      {/* ══════════════════════════════════════════════════════
          HOW IT WORKS — Three-column feature lists
      ══════════════════════════════════════════════════════ */}
      <section
        id="how-it-works"
        aria-labelledby="hiw-heading"
        style={{
          padding: "96px 24px",
          background: ds.bgSoft,
        }}
      >
        <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
          {/* Header — left-aligned */}
          <div style={{ marginBottom: "64px" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "13px",
                fontWeight: "600",
                color: ds.textBrand,
                letterSpacing: "0.04em",
                textTransform: "uppercase",
                marginBottom: "12px",
              }}
            >
              Simple process
            </span>
            <h2
              id="hiw-heading"
              style={{
                fontSize: "clamp(28px, 4vw, 44px)",
                fontWeight: "700",
                color: ds.heading,
                lineHeight: "1.1",
                letterSpacing: "-0.5px",
                margin: "0 0 16px",
                maxWidth: "500px",
              }}
            >
              Three steps to your commission
            </h2>
            <p
              style={{
                fontSize: "18px",
                color: ds.body,
                lineHeight: "1.6",
                maxWidth: "52ch",
              }}
            >
              BrokerFlow was designed around a Philippine agent's actual workflow —
              not a generic CRM built for foreign markets.
            </p>
          </div>

          {/* Three-column grid with dividers */}
          <div
            className="hiw-grid"
            style={{
              display: "grid",
              gap: "0",
              position: "relative",
            }}
          >
            {howItWorksColumns.map((col, i) => (
              <div key={col.label} className="hiw-col-wrapper" style={{ position: "relative" }}>
                {/* Vertical divider between columns (desktop) */}
                {i > 0 && (
                  <div
                    className="hiw-divider-v"
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      top: 0,
                      bottom: 0,
                      left: 0,
                      width: "1px",
                      background: ds.border,
                    }}
                  />
                )}
                {/* Horizontal divider between stacked columns (mobile) */}
                {i > 0 && (
                  <div
                    className="hiw-divider-h"
                    aria-hidden="true"
                    style={{
                      display: "none",
                      height: "1px",
                      background: ds.border,
                      margin: "0 0 48px",
                    }}
                  />
                )}
                <div
                  style={{
                    padding: i === 0 ? "0 48px 0 0" : i === 2 ? "0 0 0 48px" : "0 48px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-start",
                  }}
                  className={`hiw-col hiw-col-${i}`}
                >
                  {/* Icon container */}
                  <div
                    style={{
                      width: "48px",
                      height: "48px",
                      borderRadius: ds.rDefault,
                      background: ds.brandSofter,
                      border: `1px solid ${ds.brandMedium}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: ds.brand,
                      marginBottom: "20px",
                      flexShrink: 0,
                    }}
                  >
                    {col.icon}
                  </div>

                  {/* Category heading */}
                  <h3
                    style={{
                      fontSize: "18px",
                      fontWeight: "600",
                      color: ds.heading,
                      margin: "0 0 20px",
                      lineHeight: "1.25",
                    }}
                  >
                    {col.label}
                  </h3>

                  {/* Checklist items */}
                  <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "12px" }}>
                    {col.items.map((item) => (
                      <li
                        key={item}
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          gap: "10px",
                        }}
                      >
                        <span
                          style={{
                            width: "20px",
                            height: "20px",
                            borderRadius: "50%",
                            background: ds.brandSofter,
                            border: `1px solid ${ds.brandMedium}`,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: ds.brand,
                            flexShrink: 0,
                            marginTop: "1px",
                          }}
                          aria-hidden="true"
                        >
                          <Icon.Check />
                        </span>
                        <span style={{ fontSize: "14px", color: ds.body, lineHeight: "1.5" }}>
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <style>{`
        .hiw-grid { grid-template-columns: 1fr 1fr 1fr; }
        .hiw-col-0 { padding: 0 48px 0 0 !important; }
        .hiw-col-1 { padding: 0 48px !important; }
        .hiw-col-2 { padding: 0 0 0 48px !important; }
        @media (max-width: 768px) {
          .hiw-grid { grid-template-columns: 1fr; }
          .hiw-col-0, .hiw-col-1, .hiw-col-2 { padding: 0 !important; }
          .hiw-divider-v { display: none !important; }
          .hiw-divider-h { display: block !important; }
          .hiw-col-wrapper:nth-child(2) .hiw-divider-h { margin-top: 48px; }
          .hiw-col-wrapper:nth-child(3) .hiw-divider-h { margin-top: 48px; }
        }
      `}</style>

      {/* ══════════════════════════════════════════════════════
          PRICING — Two cards with highlighted plan
      ══════════════════════════════════════════════════════ */}
      <section
        id="pricing"
        aria-labelledby="pricing-heading"
        style={{
          padding: "96px 24px",
          background: ds.bg,
        }}
      >
        <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
          {/* Header */}
          <div style={{ textAlign: "center", marginBottom: "64px" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "13px",
                fontWeight: "600",
                color: ds.textBrand,
                letterSpacing: "0.04em",
                textTransform: "uppercase",
                marginBottom: "12px",
              }}
            >
              Pricing
            </span>
            <h2
              id="pricing-heading"
              style={{
                fontSize: "clamp(28px, 4vw, 44px)",
                fontWeight: "700",
                color: ds.heading,
                lineHeight: "1.1",
                letterSpacing: "-0.5px",
                margin: "0 0 16px",
              }}
            >
              Simple, agent-friendly pricing
            </h2>
            <p
              style={{
                fontSize: "18px",
                color: ds.body,
                lineHeight: "1.6",
                maxWidth: "52ch",
                margin: "0 auto",
              }}
            >
              Pay per deal or go unlimited. No hidden fees, no lock-in.
              GCash accepted.
            </p>
          </div>

          {/* Two pricing cards */}
          <div
            className="pricing-grid"
            style={{
              display: "grid",
              gap: "24px",
            }}
          >
            {plans.map((plan) => (
              <div
                key={plan.name}
                style={{
                  position: "relative",
                  background: plan.highlighted
                    ? `linear-gradient(180deg, ${ds.brandSofter} 0%, ${ds.bg} 100%)`
                    : ds.bg,
                  border: `1px solid ${plan.highlighted ? ds.brand : ds.border}`,
                  borderRadius: ds.rBase,
                  padding: "40px 36px",
                  boxShadow: plan.highlighted ? `0 0 0 1px ${ds.brand}, ${ds.shadowMd}` : ds.shadowXs,
                  display: "flex",
                  flexDirection: "column",
                  gap: "0",
                }}
              >
                {/* Recommended badge */}
                {plan.badge && (
                  <div
                    style={{
                      position: "absolute",
                      top: "-13px",
                      left: "50%",
                      transform: "translateX(-50%)",
                      background: ds.brand,
                      color: ds.white,
                      fontSize: "11px",
                      fontWeight: "600",
                      padding: "4px 12px",
                      borderRadius: ds.rFull,
                      whiteSpace: "nowrap",
                      letterSpacing: "0.02em",
                    }}
                    aria-label="Recommended plan"
                  >
                    {plan.badge}
                  </div>
                )}

                {/* Plan name */}
                <h3
                  style={{
                    fontSize: "18px",
                    fontWeight: "600",
                    color: ds.heading,
                    margin: "0 0 6px",
                  }}
                >
                  {plan.name}
                </h3>

                {/* Description */}
                <p style={{ fontSize: "14px", color: ds.body, margin: "0 0 24px", lineHeight: "1.5" }}>
                  {plan.desc}
                </p>

                {/* Price */}
                <div style={{ display: "flex", alignItems: "baseline", gap: "4px", marginBottom: "28px" }}>
                  <span
                    style={{
                      fontSize: "clamp(36px, 5vw, 48px)",
                      fontWeight: "700",
                      color: ds.heading,
                      letterSpacing: "-1px",
                      lineHeight: "1",
                    }}
                  >
                    {plan.price}
                  </span>
                  <span style={{ fontSize: "14px", color: ds.subtle, fontWeight: "500" }}>
                    {plan.suffix}
                  </span>
                </div>

                {/* CTA button */}
                <Link
                  href={plan.ctaHref}
                  style={{
                    ...(plan.highlighted ? btnBrand : btnSecondary),
                    padding: "12px 24px",
                    justifyContent: "center",
                    width: "100%",
                    fontSize: "14px",
                    marginBottom: "28px",
                    boxSizing: "border-box",
                  }}
                >
                  {plan.cta}
                </Link>

                {/* Divider */}
                <div
                  aria-hidden="true"
                  style={{ height: "1px", background: ds.border, marginBottom: "28px" }}
                />

                {/* Feature list */}
                <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "14px" }}>
                  {plan.features.map((f) => (
                    <li
                      key={f}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                      }}
                    >
                      <span
                        style={{
                          width: "18px",
                          height: "18px",
                          borderRadius: "50%",
                          background: ds.brandSofter,
                          border: `1px solid ${ds.brandMedium}`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: ds.brand,
                          flexShrink: 0,
                        }}
                        aria-hidden="true"
                      >
                        <Icon.Check />
                      </span>
                      <span style={{ fontSize: "14px", color: ds.body }}>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Annual nudge */}
          <p
            style={{
              textAlign: "center",
              marginTop: "32px",
              fontSize: "14px",
              color: ds.subtle,
            }}
          >
            Save 2 months with{" "}
            <Link
              href="/checkout"
              style={{ color: ds.textBrand, textDecoration: "underline", fontWeight: "500" }}
            >
              annual billing
            </Link>
            . GCash and credit card accepted.
          </p>
        </div>
      </section>

      <style>{`
        .pricing-grid { grid-template-columns: 1fr 1fr; }
        @media (max-width: 640px) {
          .pricing-grid { grid-template-columns: 1fr; }
        }
      `}</style>

      {/* ══════════════════════════════════════════════════════
          FOOTER — Multi-band
      ══════════════════════════════════════════════════════ */}
      <footer
        style={{
          background: ds.heading,
          color: "rgba(255,255,255,0.75)",
        }}
        role="contentinfo"
      >
        <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "80px 24px 0" }}>

          {/* Newsletter band */}
          <div
            style={{
              textAlign: "center",
              paddingBottom: "72px",
              borderBottom: `1px solid rgba(255,255,255,0.08)`,
            }}
          >
            <h2
              style={{
                fontSize: "clamp(24px, 3vw, 36px)",
                fontWeight: "700",
                color: ds.white,
                lineHeight: "1.2",
                letterSpacing: "-0.5px",
                margin: "0 0 24px",
                maxWidth: "480px",
                marginLeft: "auto",
                marginRight: "auto",
              }}
            >
              Stay ahead of the market
            </h2>

            <form
              onSubmit={(e) => e.preventDefault()}
              className="newsletter-form"
              style={{
                display: "flex",
                gap: "8px",
                maxWidth: "420px",
                margin: "0 auto",
              }}
              aria-label="Newsletter sign-up"
            >
              <div
                style={{
                  flex: 1,
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    left: "12px",
                    color: "rgba(255,255,255,0.4)",
                    display: "flex",
                    alignItems: "center",
                    pointerEvents: "none",
                  }}
                >
                  <Icon.Mail />
                </span>
                <input
                  type="email"
                  placeholder="your@email.com"
                  aria-label="Email address"
                  style={{
                    width: "100%",
                    padding: "10px 14px 10px 42px",
                    background: "rgba(255,255,255,0.07)",
                    border: "1px solid rgba(255,255,255,0.12)",
                    borderRadius: ds.rDefault,
                    color: ds.white,
                    fontSize: "14px",
                    outline: "2px solid transparent",
                    outlineOffset: "2px",
                    boxSizing: "border-box",
                  }}
                />
              </div>
              <button
                type="submit"
                style={{
                  ...btnBrand,
                  padding: "10px 20px",
                  flexShrink: 0,
                }}
              >
                Subscribe
              </button>
            </form>
          </div>

          {/* Sitemap band */}
          <div
            className="sitemap-grid"
            style={{
              display: "grid",
              gap: "48px",
              padding: "64px 0",
              borderBottom: `1px solid rgba(255,255,255,0.08)`,
            }}
          >
            {sitemapColumns.map((col) => (
              <div key={col.heading}>
                <h3
                  style={{
                    fontSize: "13px",
                    fontWeight: "700",
                    color: ds.white,
                    letterSpacing: "0.05em",
                    textTransform: "uppercase",
                    margin: "0 0 20px",
                  }}
                >
                  {col.heading}
                </h3>
                <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "12px" }}>
                  {col.links.map((link) => (
                    <li key={link}>
                      <a
                        href="#"
                        style={{
                          fontSize: "14px",
                          color: "rgba(255,255,255,0.6)",
                          textDecoration: "none",
                          transition: "color 0.15s",
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.color = ds.white)}
                        onMouseLeave={(e) => (e.currentTarget.style.color = "rgba(255,255,255,0.6)")}
                      >
                        {link}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Contact band */}
          <div
            className="contact-band"
            style={{
              display: "flex",
              gap: "48px",
              padding: "64px 0",
              borderBottom: `1px solid rgba(255,255,255,0.08)`,
              flexWrap: "wrap",
            }}
          >
            {contactItems.map((c) => (
              <div
                key={c.label}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "12px",
                  flex: "1 1 200px",
                }}
              >
                <span
                  style={{
                    color: ds.brand,
                    display: "flex",
                    alignItems: "center",
                    marginTop: "2px",
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                >
                  {c.icon}
                </span>
                <div>
                  <div style={{ fontSize: "12px", color: "rgba(255,255,255,0.4)", marginBottom: "4px" }}>
                    {c.label}
                  </div>
                  <div style={{ fontSize: "14px", color: ds.white, fontWeight: "500" }}>
                    {c.value}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Bottom bar */}
          <div
            className="footer-bottom"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "24px 0",
              flexWrap: "wrap",
              gap: "16px",
            }}
          >
            {/* Brand */}
            <Link
              href="/"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                textDecoration: "none",
              }}
              aria-label="BrokerFlow home"
            >
              <span
                style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "6px",
                  background: `linear-gradient(135deg, ${ds.brand} 0%, ${ds.brandStrong} 100%)`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: ds.white,
                  fontWeight: "700",
                  fontSize: "11px",
                }}
                aria-hidden="true"
              >
                BF
              </span>
              <span style={{ fontSize: "14px", fontWeight: "600", color: ds.white }}>
                BrokerFlow
              </span>
            </Link>

            {/* Copyright */}
            <span style={{ fontSize: "13px", color: "rgba(255,255,255,0.4)", textAlign: "center", flex: "1" }}>
              © {new Date().getFullYear()} BrokerFlow PH. All rights reserved.
            </span>

            {/* Language selector */}
            <button
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 10px",
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: ds.rDefault,
                color: "rgba(255,255,255,0.6)",
                fontSize: "13px",
                cursor: "pointer",
                fontWeight: "500",
              }}
              aria-label="Select language: English (PH)"
            >
              <Icon.Globe />
              English (PH)
              <Icon.ChevronDown />
            </button>
          </div>
        </div>
      </footer>

      <style>{`
        .sitemap-grid { grid-template-columns: repeat(4, 1fr); }
        .newsletter-form { flex-direction: row; }
        @media (max-width: 768px) {
          .sitemap-grid { grid-template-columns: repeat(2, 1fr); }
          .footer-bottom { flex-direction: column; align-items: flex-start; }
          .footer-bottom span { text-align: left; }
        }
        @media (max-width: 480px) {
          .sitemap-grid { grid-template-columns: 1fr; }
          .newsletter-form { flex-direction: column; }
          .newsletter-form input { width: 100%; }
          .newsletter-form button { width: 100%; justify-content: center; }
        }
      `}</style>

      {/* ══════════════════════════════════════════════════════
          TYPEUI PANEL (required)
      ══════════════════════════════════════════════════════ */}
      <div
        role="complementary"
        aria-label="TypeUI"
        style={{
          position: "fixed",
          left: "50%",
          bottom: "24px",
          transform: "translateX(-50%)",
          zIndex: 2147483647,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "8px",
          padding: "10px 16px",
          background: "rgba(0,0,0,0.5)",
          color: "#fff",
          backdropFilter: "blur(8px)",
          WebkitBackdropFilter: "blur(8px)",
          borderRadius: "9999px",
          font: "500 14px/20px system-ui,sans-serif",
          boxShadow: "0 10px 24px rgba(0,0,0,0.25)",
          whiteSpace: "nowrap",
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
          <path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>
        </svg>
        TypeUI
      </div>

    </div>
  );
}

/* ─── Feature item sub-component ──────────────────────────────────────── */
function FeatureItem({
  icon,
  title,
  body,
  color,
  border,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  color: string;
  border: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: "16px",
      }}
    >
      {/* Circular icon container */}
      <div
        style={{
          width: "48px",
          height: "48px",
          borderRadius: "8px",
          background: color,
          border: `1px solid ${border}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--ds-brand)",
          flexShrink: 0,
        }}
        aria-hidden="true"
      >
        {icon}
      </div>

      {/* Text block */}
      <div>
        <h3
          style={{
            fontSize: "16px",
            fontWeight: "600",
            color: "var(--ds-text-heading)",
            margin: "0 0 8px",
            lineHeight: "1.25",
          }}
        >
          {title}
        </h3>
        <p
          style={{
            fontSize: "14px",
            color: "var(--ds-text-body)",
            lineHeight: "1.6",
            margin: 0,
            maxWidth: "40ch",
          }}
        >
          {body}
        </p>
      </div>
    </div>
  );
}
