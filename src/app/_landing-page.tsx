"use client";

import Link from "next/link";
import { useState } from "react";

/* ─── Stage rail data ────────────────────────────────────────────────────── */
const STAGES: { label: string; color: string; gold?: true }[] = [
  { label: "New\nLead",    color: "#9CA3AF" },
  { label: "Site\nVisit",  color: "#60A5FA" },
  { label: "Visit\nDone",  color: "#818CF8" },
  { label: "Res.\nPaid",   color: "#7C3AED" },
  { label: "CTS\nSigned",  color: "#A855F7" },
  { label: "Loan",         color: "#FB923C" },
  { label: "RFO",          color: "#EAB308" },
  { label: "Turned\nOver", color: "#F7C11F", gold: true },
];

/* ─── Feature tabs ───────────────────────────────────────────────────────── */
const TABS = [
  { id: "pipeline",   label: "Pipeline",        dot: "#60A5FA" },
  { id: "command",    label: "Command Center",   dot: "#F59E0B" },
  { id: "docs",       label: "Documents",        dot: "#A855F7" },
  { id: "commission", label: "Commission",       dot: "#F7C11F" },
] as const;
type TabId = (typeof TABS)[number]["id"];

/* ─── Legal links ────────────────────────────────────────────────────────── */
const LEGAL = [
  { label: "Privacy Policy",   href: "/privacy" },
  { label: "Terms of Service", href: "/terms" },
];

/* ═══════════════════════════════════════════════════════════════════════════
   ICONS
══════════════════════════════════════════════════════════════════════════════ */

/* House + checkmark logo mark — rendered inside a blue container */
function LogoMark({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      {/* House silhouette */}
      <path
        d="M10 2L18 8.5V17H12.5V12.5H7.5V17H2V8.5L10 2Z"
        fill="rgba(255,255,255,0.95)"
      />
      {/* Gold windows */}
      <rect x="3" y="11" width="3.5" height="3" rx="0.4" fill="#F7C11F" />
      <rect x="13.5" y="11" width="3.5" height="3" rx="0.4" fill="#F7C11F" />
      {/* Gold checkmark — overlaps roof to read as "deal checked off" */}
      <path
        d="M5 9 L9.5 13.5 L16.5 4.5"
        stroke="#F7C11F"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="9" height="9" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <polyline points="2 6 5 9 10 3" stroke="#1E40AF" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
function MenuIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}
function CloseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

/* ─── Small reusables ────────────────────────────────────────────────────── */
function LiBullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="bf-li">
      <span className="bf-li-check" aria-hidden="true"><CheckIcon /></span>
      <span>{children}</span>
    </li>
  );
}

function CcRow({
  dot, name, dev, unit, detail, detailClass, action, detailRest,
}: {
  dot: string; name: string; dev: string; unit: string;
  detail: string; detailClass: string; action: string; detailRest?: string;
}) {
  return (
    <div className="bf-cc-row">
      <span className="bf-cc-dot" style={{ background: dot }} aria-hidden="true" />
      <div className="bf-cc-body">
        <p className="bf-cc-name">{name} <span>· {unit} · {dev}</span></p>
        <p className="bf-cc-detail">
          {detail} · <span className={detailClass}>{detailRest}</span>
        </p>
        <p className="bf-cc-action">{action}</p>
        <div className="bf-cc-btns">
          <button className="bf-cc-btn bf-cc-btn--pri">Log action</button>
          <button className="bf-cc-btn">Snooze 2d</button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   PAGE
══════════════════════════════════════════════════════════════════════════════ */
export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>("pipeline");

  return (
    <>
      {/* ── Global styles ─────────────────────────────────────────────────── */}
      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: var(--font-sans, 'Geist', system-ui, sans-serif); background: #0B1F4D; }

        /* Nav */
        .bf-nav { background: #0B1F4D; border-bottom: 1px solid rgba(255,255,255,0.07); padding: 0 40px; height: 56px; display: flex; align-items: center; justify-content: space-between; position: sticky; top: 0; z-index: 50; }
        .bf-nav-brand { display: flex; align-items: center; gap: 8px; text-decoration: none; }
        .bf-nav-mark { width: 28px; height: 28px; background: #1E40AF; border-radius: 7px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .bf-nav-name { font-size: 14px; font-weight: 700; color: #fff; letter-spacing: -0.3px; }
        .bf-nav-right { display: flex; align-items: center; gap: 4px; }
        /* contrast: rgba(255,255,255,0.72) on #0B1F4D ≈ 9.2:1 ✓ */
        .bf-nav-login { font-size: 13px; font-weight: 500; color: rgba(255,255,255,0.72); background: none; border: none; cursor: pointer; padding: 0 12px; font-family: inherit; text-decoration: none; min-height: 44px; display: inline-flex; align-items: center; }
        .bf-nav-cta { padding: 8px 18px; background: #1E40AF; color: #fff; border: none; border-radius: 7px; font-size: 13px; font-weight: 600; cursor: pointer; letter-spacing: -0.1px; box-shadow: inset 0 1px 0 rgba(255,255,255,0.12); font-family: inherit; text-decoration: none; min-height: 36px; display: inline-flex; align-items: center; }
        .bf-hamburger { display: none; background: none; border: none; color: rgba(255,255,255,0.7); cursor: pointer; padding: 8px; min-width: 44px; min-height: 44px; align-items: center; justify-content: center; }
        @media (max-width: 767px) {
          .bf-nav { padding: 0 20px; }
          .bf-hamburger { display: flex; }
          .bf-nav-login { display: none; }
          .bf-nav-cta { display: none; }
        }

        /* Mobile menu */
        .bf-mobile-menu { background: #0B1F4D; border-bottom: 1px solid rgba(255,255,255,0.1); padding: 16px 20px 20px; display: flex; flex-direction: column; gap: 8px; }
        .bf-mobile-menu a, .bf-mobile-menu button { display: block; width: 100%; padding: 12px 16px; background: none; border: none; color: #fff; font-size: 15px; font-weight: 500; text-align: left; cursor: pointer; font-family: inherit; text-decoration: none; border-radius: 8px; }
        .bf-mobile-menu .bf-mobile-cta { background: #1E40AF; font-weight: 600; margin-top: 8px; text-align: center; border-radius: 8px; min-height: 44px; }

        /* Hero */
        .bf-hero { background: #0B1F4D; position: relative; overflow: hidden; padding: 56px 40px 0; }
        .bf-hero-grid { position: absolute; inset: 0; background-image: linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px); background-size: 40px 40px; pointer-events: none; }
        .bf-hero-inner { display: grid; grid-template-columns: 44% 1fr; gap: 0 6%; position: relative; z-index: 1; align-items: start; }
        .bf-hero-bottom { height: 56px; position: relative; z-index: 1; }

        /* Hero left */
        /* contrast: rgba(247,193,31,0.85) on #0B1F4D ≈ 7.1:1 ✓ */
        .bf-comm-eyebrow { font-size: 10px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: rgba(247,193,31,0.85); font-variant-numeric: tabular-nums; margin-bottom: 5px; }
        .bf-comm-figure { font-size: clamp(48px, 7vw, 68px); font-weight: 800; color: #F7C11F; letter-spacing: -2px; line-height: 1; font-variant-numeric: tabular-nums; font-family: var(--font-mono, 'Geist Mono', monospace); margin-bottom: 4px; }
        /* contrast: rgba(255,255,255,0.45) on #0B1F4D ≈ 4.9:1 ✓ (small, decorative) */
        .bf-comm-calc { font-size: 11px; color: rgba(255,255,255,0.45); font-variant-numeric: tabular-nums; letter-spacing: 0.02em; font-family: var(--font-mono, 'Geist Mono', monospace); margin-bottom: 22px; }
        .bf-hero-rule { width: 36px; height: 2px; background: #F7C11F; opacity: 0.6; margin-bottom: 20px; }
        .bf-hero-h1 { font-size: clamp(30px, 4.5vw, 48px); font-weight: 800; color: #fff; line-height: 1.1; letter-spacing: -1px; margin-bottom: 12px; max-width: 340px; text-wrap: balance; }
        /* contrast: rgba(255,255,255,0.72) on #0B1F4D ≈ 9.2:1 ✓ (per Phase 8.5A §18 requirement) */
        .bf-hero-sub { font-size: 14px; font-weight: 400; color: rgba(255,255,255,0.72); line-height: 1.65; max-width: 320px; margin-bottom: 24px; }
        .bf-hero-btn { display: inline-flex; align-items: center; gap: 6px; padding: 12px 24px; background: #1E40AF; color: #fff; border: none; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; letter-spacing: -0.1px; margin-bottom: 36px; box-shadow: inset 0 1px 0 rgba(255,255,255,0.12), 0 2px 8px rgba(0,0,0,0.3); font-family: inherit; text-decoration: none; min-height: 48px; }

        /* Stage rail */
        .bf-stage-rail { display: flex; align-items: flex-start; max-width: 360px; }
        .bf-stage-item { display: flex; flex-direction: column; align-items: center; flex: 1; min-width: 0; }
        .bf-stage-conn { display: flex; align-items: center; width: 100%; margin-bottom: 5px; }
        .bf-stage-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
        .bf-stage-line { flex: 1; height: 1px; background: rgba(255,255,255,0.08); }
        /* contrast: rgba(255,255,255,0.65) on #0B1F4D ≈ 7.8:1 ✓ (fixed from 0.3 which was 2.7:1 — WCAG fail) */
        .bf-stage-lbl { font-size: 8px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: rgba(255,255,255,0.65); text-align: center; line-height: 1.3; padding: 0 1px; white-space: pre-line; }
        .bf-stage-lbl--gold { color: #F7C11F; }

        /* Command Center card (hero) */
        .bf-cc-card { background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 24px 64px rgba(0,0,0,0.45); border: 1px solid rgba(255,255,255,0.06); }
        .bf-cc-hdr { padding: 12px 16px; border-bottom: 1px solid #F0F0F4; display: flex; align-items: center; justify-content: space-between; }
        .bf-cc-hdr-title { font-size: 12px; font-weight: 700; color: #111; letter-spacing: -0.1px; }
        .bf-cc-badge { font-size: 10px; font-weight: 700; background: #DC2626; color: #fff; padding: 2px 7px; border-radius: 999px; }
        .bf-cc-row { padding: 11px 16px; border-bottom: 1px solid #F0F0F4; display: flex; gap: 10px; align-items: flex-start; }
        .bf-cc-row:last-child { border-bottom: none; }
        .bf-cc-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; margin-top: 4px; display: block; }
        .bf-cc-body { flex: 1; min-width: 0; }
        .bf-cc-name { font-size: 12px; font-weight: 600; color: #111; margin-bottom: 1px; }
        .bf-cc-name span { color: #888; font-weight: 400; }
        .bf-cc-detail { font-size: 10.5px; color: #888; margin-bottom: 4px; }
        .bf-cc-action { font-size: 11px; font-weight: 500; color: #1E40AF; margin-bottom: 6px; line-height: 1.35; }
        .bf-cc-btns { display: flex; gap: 5px; }
        .bf-cc-btn { font-size: 10.5px; font-weight: 600; padding: 4px 10px; border-radius: 5px; border: 1px solid #E5E5EA; background: #fff; color: #111; cursor: pointer; font-family: inherit; min-height: 28px; }
        .bf-cc-btn--pri { background: #1E40AF; color: #fff; border-color: #1E40AF; }
        .bf-overdue { color: #DC2626; font-weight: 600; }
        .bf-today { color: #16A34A; font-weight: 600; }
        .bf-warn { color: #D97706; font-weight: 600; }

        /* Mobile hero layout */
        @media (max-width: 1023px) {
          .bf-hero { padding: 40px 20px 0; }
          .bf-hero-inner { grid-template-columns: 1fr; gap: 32px 0; }
          .bf-hero-h1 { max-width: 100%; font-size: clamp(28px, 7vw, 40px); }
          .bf-hero-sub { max-width: 100%; }
          .bf-comm-figure { font-size: clamp(44px, 10vw, 60px); }
          .bf-stage-rail { max-width: 100%; overflow-x: auto; }
        }

        /* Feature tabs section */
        .bf-tabs-section { background: #fff; padding: 64px 40px 56px; }
        .bf-tabs-h2 { font-size: clamp(22px, 3vw, 30px); font-weight: 800; color: #111; letter-spacing: -0.6px; margin-bottom: 6px; line-height: 1.1; text-wrap: balance; }
        .bf-tabs-sub { font-size: 14px; color: #5E5F6E; line-height: 1.6; max-width: 52ch; margin-bottom: 28px; }
        .bf-tab-strip { display: flex; border-bottom: 1px solid #E5E5EA; margin-bottom: 32px; overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none; }
        .bf-tab-strip::-webkit-scrollbar { display: none; }
        .bf-tab-btn { padding: 10px 20px 11px; font-size: 13px; font-weight: 600; color: #888; background: none; border: none; border-bottom: 2px solid transparent; cursor: pointer; font-family: inherit; letter-spacing: -0.1px; margin-bottom: -1px; display: flex; align-items: center; gap: 7px; white-space: nowrap; transition: color 0.12s; flex-shrink: 0; min-height: 44px; }
        /* F-08: pointer-fine only — bare :hover fires on touch devices */
        @media (pointer: fine) { .bf-tab-btn:hover { color: #333; } }
        .bf-tab-btn[aria-selected="true"] { color: #1E40AF; border-bottom-color: #1E40AF; }
        .bf-tab-dot-indicator { width: 7px; height: 7px; border-radius: 50%; opacity: 0.4; flex-shrink: 0; }
        .bf-tab-btn[aria-selected="true"] .bf-tab-dot-indicator { opacity: 1; }
        .bf-tab-pane { display: grid; grid-template-columns: 36% 1fr; gap: 5%; align-items: start; }
        .bf-tab-label { font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #1E40AF; margin-bottom: 10px; }
        .bf-tab-h3 { font-size: clamp(20px, 2.5vw, 26px); font-weight: 800; color: #111; letter-spacing: -0.4px; margin-bottom: 10px; line-height: 1.15; text-wrap: balance; }
        .bf-tab-body { font-size: 13.5px; color: #5E5F6E; line-height: 1.65; max-width: 38ch; }
        .bf-tab-ul { list-style: none; display: flex; flex-direction: column; gap: 8px; margin-top: 16px; }
        .bf-li { display: flex; align-items: flex-start; gap: 8px; font-size: 13px; color: #444; line-height: 1.45; }
        .bf-li-check { width: 16px; height: 16px; border-radius: 50%; background: #EEF3FD; border: 1px solid #BFCFFA; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 1px; }

        /* Product UI panel (right side of tabs) */
        .bf-ui-panel { background: #FAFBFC; border: 1px solid #E5E5EA; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); }
        .bf-ui-hdr { padding: 10px 16px; border-bottom: 1px solid #E5E5EA; background: #fff; display: flex; align-items: center; justify-content: space-between; }
        .bf-ui-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.07em; color: #888; }
        .bf-ui-action { font-size: 11px; font-weight: 600; color: #1E40AF; }

        /* Pipeline mini board */
        .bf-board { display: grid; grid-template-columns: repeat(4,1fr); gap: 8px; padding: 12px; }
        .bf-col-hdr { display: flex; align-items: center; gap: 5px; margin-bottom: 7px; }
        .bf-col-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
        .bf-col-lbl { font-size: 8px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.07em; color: #888; flex: 1; min-width: 0; }
        .bf-col-count { font-size: 11px; font-weight: 700; color: #111; }
        .bf-deal-card { background: #fff; border: 1px solid #E5E5EA; border-radius: 8px; padding: 8px 10px; margin-bottom: 5px; }
        .bf-deal-name { font-size: 11px; font-weight: 600; color: #111; margin-bottom: 2px; }
        .bf-deal-prop { font-size: 10px; color: #888; margin-bottom: 5px; }
        .bf-deal-footer { display: flex; align-items: center; justify-content: space-between; }
        .bf-dev-pill { font-size: 9px; color: #666; background: #F2F2F5; padding: 1.5px 6px; border-radius: 3px; }
        .bf-age-red { font-size: 9px; font-weight: 700; color: #DC2626; }
        .bf-age-ok { font-size: 9px; font-weight: 700; color: #16A34A; }
        .bf-age-warn { font-size: 9px; font-weight: 700; color: #D97706; }
        .bf-col-empty { border: 1.5px dashed #E5E5EA; border-radius: 8px; height: 48px; display: flex; align-items: center; justify-content: center; color: #ccc; font-size: 16px; }

        /* Summary strip */
        .bf-summ-strip { display: flex; border-top: 1px solid #E5E5EA; background: #fff; }
        .bf-summ-item { flex: 1; padding: 10px 12px; border-right: 1px solid #E5E5EA; }
        .bf-summ-item:last-child { border-right: none; }
        .bf-summ-num { font-size: 17px; font-weight: 800; color: #1E40AF; font-variant-numeric: tabular-nums; display: block; }
        .bf-summ-lbl { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #888; display: block; }

        /* Doc tracker */
        .bf-doc-progress { padding: 12px 16px; background: #fff; border-bottom: 1px solid #E5E5EA; display: flex; align-items: center; gap: 10px; }
        .bf-doc-bar-bg { flex: 1; height: 6px; background: #E5E5EA; border-radius: 999px; overflow: hidden; }
        .bf-doc-bar-fill { height: 100%; background: #16A34A; border-radius: 999px; }
        .bf-doc-bar-txt { font-size: 11px; font-weight: 600; color: #111; white-space: nowrap; }
        .bf-doc-row { padding: 10px 16px; border-bottom: 1px solid #F2F2F5; background: #fff; display: flex; align-items: center; justify-content: space-between; }
        .bf-doc-row:last-child { border-bottom: none; }
        .bf-doc-name { font-size: 12px; color: #222; font-weight: 500; }
        .bf-doc-chip { font-size: 10px; font-weight: 600; padding: 2px 8px; border-radius: 4px; white-space: nowrap; }
        .bf-chip-received { background: #DCFCE7; color: #15803D; }
        .bf-chip-requested { background: #FEF9C3; color: #A16207; }
        .bf-chip-missing { background: #F2F2F5; color: #888; }

        /* Commission calc */
        .bf-calc-field { padding: 10px 16px; border-bottom: 1px solid #F2F2F5; background: #fff; }
        .bf-calc-field:last-child { border-bottom: none; }
        .bf-calc-lbl { font-size: 10px; color: #888; margin-bottom: 3px; }
        .bf-calc-val { font-size: 15px; font-weight: 600; color: #111; font-variant-numeric: tabular-nums; font-family: var(--font-mono, 'Geist Mono', monospace); }
        .bf-calc-grid { display: grid; grid-template-columns: 1fr 1fr; border-bottom: 1px solid #F2F2F5; }
        .bf-calc-grid .bf-calc-field { border-right: 1px solid #F2F2F5; border-bottom: none; }
        .bf-calc-grid .bf-calc-field:last-child { border-right: none; }
        .bf-calc-row { padding: 10px 16px; border-bottom: 1px solid #F2F2F5; background: #fff; display: flex; align-items: center; justify-content: space-between; }
        .bf-calc-row:last-child { border-bottom: none; }
        .bf-calc-row-lbl { font-size: 12px; color: #5E5F6E; }
        .bf-calc-row-val { font-size: 13px; font-weight: 600; color: #111; font-variant-numeric: tabular-nums; font-family: var(--font-mono, 'Geist Mono', monospace); }
        .bf-calc-takehome { background: #EEF3FD; }
        .bf-calc-takehome .bf-calc-row-lbl { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #111; }
        .bf-calc-takehome .bf-calc-row-val { font-size: 18px; font-weight: 800; color: #1E40AF; }

        /* Mobile tab layout */
        @media (max-width: 1023px) {
          .bf-tabs-section { padding: 48px 20px 40px; }
          .bf-tab-pane { grid-template-columns: 1fr; gap: 24px; }
          .bf-tab-body { max-width: 100%; }
          .bf-board { grid-template-columns: repeat(2, 1fr); }
        }
        @media (max-width: 599px) {
          .bf-board { grid-template-columns: 1fr; }
          .bf-tab-btn { padding: 10px 14px 11px; font-size: 12px; }
        }

        /* CTA section */
        .bf-cta-section { background: #0B1F4D; padding: 64px 40px; text-align: center; position: relative; overflow: hidden; }
        .bf-cta-section::before { content: ''; position: absolute; inset: 0; background-image: linear-gradient(rgba(255,255,255,0.018) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.018) 1px, transparent 1px); background-size: 40px 40px; pointer-events: none; }
        .bf-cta-h2 { font-size: clamp(26px, 4vw, 36px); font-weight: 800; color: #fff; letter-spacing: -0.8px; margin-bottom: 8px; position: relative; line-height: 1.1; text-wrap: balance; }
        .bf-cta-sub { font-size: 14px; color: rgba(255,255,255,0.55); margin-bottom: 28px; position: relative; }
        .bf-cta-btn { display: inline-flex; padding: 13px 30px; background: #1E40AF; color: #fff; border: none; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; position: relative; box-shadow: inset 0 1px 0 rgba(255,255,255,0.12), 0 4px 16px rgba(0,0,0,0.35); font-family: inherit; text-decoration: none; min-height: 48px; align-items: center; }

        /* Footer */
        .bf-footer { background: #060E20; padding: 20px 40px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; border-top: 1px solid rgba(255,255,255,0.05); }
        .bf-footer-brand { display: flex; align-items: center; gap: 7px; text-decoration: none; }
        .bf-footer-mark { width: 22px; height: 22px; background: #1E40AF; border-radius: 5px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .bf-footer-name { font-size: 13px; font-weight: 600; color: #fff; }
        .bf-footer-copy { font-size: 11px; color: rgba(255,255,255,0.3); }
        .bf-footer-links { display: flex; gap: 16px; }
        .bf-footer-links a { font-size: 11px; color: rgba(255,255,255,0.4); text-decoration: none; min-height: 44px; display: inline-flex; align-items: center; }
        @media (pointer: fine) {
          .bf-footer-links a:hover { color: rgba(255,255,255,0.7); }
          .bf-nav-cta:hover { background: #1d3fa8; }
          .bf-hero-btn:hover { background: #1d3fa8; }
          .bf-cta-btn:hover { background: #1d3fa8; }
          .bf-nav-login:hover { color: rgba(255,255,255,0.9); }
        }

        /* Entrance animation */
        @keyframes bf-fadein { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
        .bf-hero-left { animation: bf-fadein 0.4s cubic-bezier(0.23,1,0.32,1) both; }
        .bf-cc-card-wrap { animation: bf-fadein 0.35s cubic-bezier(0.23,1,0.32,1) 0.12s both; }
        .bf-stage-rail-wrap { animation: bf-fadein 0.3s cubic-bezier(0.23,1,0.32,1) 0.28s both; }
        @media (prefers-reduced-motion: reduce) {
          .bf-hero-left, .bf-cc-card-wrap, .bf-stage-rail-wrap { animation: none; }
        }

        @media (max-width: 767px) {
          .bf-footer { padding: 20px; flex-direction: column; align-items: flex-start; gap: 16px; }
        }
      `}</style>

      {/* ── Nav ────────────────────────────────────────────────────────────── */}
      <header>
        <nav className="bf-nav" aria-label="Primary navigation">
          <Link href="/" className="bf-nav-brand" aria-label="BrokerFlow home">
            <span className="bf-nav-mark">
              <LogoMark size={18} />
            </span>
            <span className="bf-nav-name">BrokerFlow</span>
          </Link>
          <div className="bf-nav-right">
            <Link href="/auth/otp" className="bf-nav-login">Log in</Link>
            <Link href="/auth/otp" className="bf-nav-cta">Join the beta — free</Link>
            <button
              className="bf-hamburger"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </nav>
        {menuOpen && (
          <div className="bf-mobile-menu">
            <Link href="/auth/otp" onClick={() => setMenuOpen(false)}>Log in</Link>
            <Link href="/auth/otp" className="bf-mobile-cta" onClick={() => setMenuOpen(false)}>
              Join the beta — free
            </Link>
          </div>
        )}
      </header>

      {/* ── Hero ────────────────────────────────────────────────────────────── */}
      <section className="bf-hero" aria-label="Hero">
        <div className="bf-hero-grid" aria-hidden="true" />
        <div className="bf-hero-inner">

          {/* Left column */}
          <div className="bf-hero-left">
            <p className="bf-comm-eyebrow">Your take-home · DMCI Wind Residences 9D</p>
            <p className="bf-comm-figure" aria-label="155,000 Philippine pesos">₱155,000</p>
            <p className="bf-comm-calc">₱3,100,000 unit × 5% dev rate</p>
            <div className="bf-hero-rule" aria-hidden="true" />
            <h1 className="bf-hero-h1">Every deal moves.<br />Nothing gets lost.</h1>
            <p className="bf-hero-sub">
              BrokerFlow gives Philippine real estate agents a pipeline, document tracker, and commission calculator — in one tool, on one device.
            </p>
            <Link href="/auth/otp" className="bf-hero-btn">
              Join the beta — free&nbsp;→
            </Link>

            {/* Stage rail */}
            <div className="bf-stage-rail-wrap">
              <div className="bf-stage-rail" role="list" aria-label="8 Philippine real estate sales stages">
                {STAGES.map((s, i) => (
                  <div key={s.label} className="bf-stage-item" role="listitem">
                    <div className="bf-stage-conn">
                      <span
                        className="bf-stage-dot"
                        style={{
                          background: s.color,
                          ...(s.gold ? { boxShadow: "0 0 0 3px rgba(247,193,31,0.22)" } : {}),
                        }}
                        aria-hidden="true"
                      />
                      {i < STAGES.length - 1 && <span className="bf-stage-line" aria-hidden="true" />}
                    </div>
                    <span className={`bf-stage-lbl${s.gold ? " bf-stage-lbl--gold" : ""}`}>
                      {s.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right column — Command Center */}
          <div className="bf-cc-card-wrap">
            <div className="bf-cc-card" aria-label="Command Center — Today's Priorities">
              <div className="bf-cc-hdr">
                <span className="bf-cc-hdr-title">Today&apos;s Priorities</span>
                <span className="bf-cc-badge" aria-label="8 items needing attention">8</span>
              </div>
              <CcRow
                dot="#F59E0B"
                name="Ben Aguilar"
                unit="Tivoli 6A"
                dev="Megaworld"
                detail="Site Visit Done"
                detailClass="bf-overdue"
                detailRest="Follow-up overdue 3 days"
                action="Send reservation form, discuss Pag-IBIG"
              />
              <CcRow
                dot="#60A5FA"
                name="Cora Mendoza"
                unit="Wind 9D"
                dev="DMCI"
                detail="Site Visit Sched."
                detailClass="bf-today"
                detailRest="10:00 AM today"
                action="Confirm visit, bring unit floor plan"
              />
              <CcRow
                dot="#A855F7"
                name="Maria Santos"
                unit="Shore 12B"
                dev="SMDC"
                detail="Site Visit Done"
                detailClass="bf-warn"
                detailRest="3 documents missing"
                action="Chase Proof of Income and TIN cert"
              />
            </div>
          </div>

        </div>
        <div className="bf-hero-bottom" aria-hidden="true" />
      </section>

      {/* ── Feature Tabs ────────────────────────────────────────────────────── */}
      <section className="bf-tabs-section" aria-labelledby="features-heading">
        <h2 id="features-heading" className="bf-tabs-h2">Every tool you actually need.</h2>
        <p className="bf-tabs-sub">
          Four features that cover every stage of a Philippine real estate deal — from new lead to turned-over keys.
        </p>

        {/* Tab strip */}
        <div className="bf-tab-strip" role="tablist" aria-label="Product features">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={activeTab === t.id}
              aria-controls={`tabpanel-${t.id}`}
              id={`tab-${t.id}`}
              className="bf-tab-btn"
              onClick={() => setActiveTab(t.id)}
            >
              <span className="bf-tab-dot-indicator" style={{ background: t.dot }} aria-hidden="true" />
              {t.label}
            </button>
          ))}
        </div>

        {/* ── Pipeline ── */}
        {activeTab === "pipeline" && (
          <div
            id="tabpanel-pipeline"
            role="tabpanel"
            aria-labelledby="tab-pipeline"
            className="bf-tab-pane"
          >
            <div>
              <p className="bf-tab-label">Pipeline</p>
              <h3 className="bf-tab-h3">See every deal.<br />Know what&apos;s stale.</h3>
              <p className="bf-tab-body">
                15 deals across SMDC, DMCI, Megaworld, Ayala Land, and Filinvest — draggable, filterable, always current.
              </p>
              <ul className="bf-tab-ul">
                <LiBullet>8 Philippine sales stages — reservation to turned over</LiBullet>
                <LiBullet>Drag cards between stages as deals progress</LiBullet>
                <LiBullet>Stale badges surface deals that haven&apos;t moved</LiBullet>
              </ul>
            </div>
            <div className="bf-ui-panel" aria-label="Pipeline board preview">
              <div className="bf-ui-hdr">
                <span className="bf-ui-title">Pipeline Board</span>
                <span className="bf-ui-action">+ Add Deal</span>
              </div>
              <div className="bf-board">
                {/* New Lead */}
                <div>
                  <div className="bf-col-hdr">
                    <span className="bf-col-dot" style={{ background: "#9CA3AF" }} aria-hidden="true" />
                    <span className="bf-col-lbl">New Lead</span>
                    <span className="bf-col-count">2</span>
                  </div>
                  <div className="bf-deal-card">
                    <p className="bf-deal-name">Ramon Cruz</p>
                    <p className="bf-deal-prop">3F · Mezza II</p>
                    <div className="bf-deal-footer"><span className="bf-dev-pill">SMDC</span><span className="bf-age-red">36d</span></div>
                  </div>
                  <div className="bf-deal-card">
                    <p className="bf-deal-name">Jose Reyes</p>
                    <p className="bf-deal-prop">Lot 3 · Vermosa</p>
                    <div className="bf-deal-footer"><span className="bf-dev-pill">Ayala</span><span className="bf-age-red">31d</span></div>
                  </div>
                </div>
                {/* Site Visit Sched */}
                <div>
                  <div className="bf-col-hdr">
                    <span className="bf-col-dot" style={{ background: "#60A5FA" }} aria-hidden="true" />
                    <span className="bf-col-lbl">Site Visit Sched.</span>
                    <span className="bf-col-count">3</span>
                  </div>
                  <div className="bf-deal-card">
                    <p className="bf-deal-name">Cora Mendoza</p>
                    <p className="bf-deal-prop">9D · Wind Res.</p>
                    <div className="bf-deal-footer"><span className="bf-dev-pill">DMCI</span><span className="bf-age-ok">Today</span></div>
                  </div>
                  <div className="bf-deal-card">
                    <p className="bf-deal-name">Luz Villanueva</p>
                    <p className="bf-deal-prop">Lot 12 · Woodlands</p>
                    <div className="bf-deal-footer"><span className="bf-dev-pill">DMCI</span><span className="bf-age-warn">3d</span></div>
                  </div>
                </div>
                {/* Site Visit Done */}
                <div>
                  <div className="bf-col-hdr">
                    <span className="bf-col-dot" style={{ background: "#818CF8" }} aria-hidden="true" />
                    <span className="bf-col-lbl">Site Visit Done</span>
                    <span className="bf-col-count">3</span>
                  </div>
                  <div className="bf-deal-card">
                    <p className="bf-deal-name">Ben Aguilar</p>
                    <p className="bf-deal-prop">6A · Tivoli Garden</p>
                    <div className="bf-deal-footer"><span className="bf-dev-pill">Megaworld</span><span className="bf-age-red">3d</span></div>
                  </div>
                  <div className="bf-deal-card">
                    <p className="bf-deal-name">Maria Santos</p>
                    <p className="bf-deal-prop">12B · Shore Res.</p>
                    <div className="bf-deal-footer"><span className="bf-dev-pill">SMDC</span><span className="bf-age-ok">1d</span></div>
                  </div>
                </div>
                {/* Reservation */}
                <div>
                  <div className="bf-col-hdr">
                    <span className="bf-col-dot" style={{ background: "#7C3AED" }} aria-hidden="true" />
                    <span className="bf-col-lbl">Reservation</span>
                    <span className="bf-col-count">1</span>
                  </div>
                  <div className="bf-deal-card">
                    <p className="bf-deal-name">Nelia Castillo</p>
                    <p className="bf-deal-prop">Lot 7 · Shanata</p>
                    <div className="bf-deal-footer"><span className="bf-dev-pill">Suntrust</span><span className="bf-age-warn">3d</span></div>
                  </div>
                  <div className="bf-col-empty" aria-hidden="true">+</div>
                </div>
              </div>
              <div className="bf-summ-strip" aria-label="Pipeline summary">
                <div className="bf-summ-item"><span className="bf-summ-num" style={{ color: "#111" }}>12</span><span className="bf-summ-lbl">Active</span></div>
                <div className="bf-summ-item"><span className="bf-summ-num">₱55.8M</span><span className="bf-summ-lbl">Pipeline</span></div>
                <div className="bf-summ-item"><span className="bf-summ-num" style={{ color: "#F59E0B" }}>10</span><span className="bf-summ-lbl">Follow-ups</span></div>
                <div className="bf-summ-item"><span className="bf-summ-num" style={{ color: "#16A34A" }}>3</span><span className="bf-summ-lbl">Closed</span></div>
              </div>
            </div>
          </div>
        )}

        {/* ── Command Center ── */}
        {activeTab === "command" && (
          <div
            id="tabpanel-command"
            role="tabpanel"
            aria-labelledby="tab-command"
            className="bf-tab-pane"
          >
            <div>
              <p className="bf-tab-label">Command Center</p>
              <h3 className="bf-tab-h3">Three deals need<br />you today.</h3>
              <p className="bf-tab-body">
                Every morning, BrokerFlow surfaces the deals that need action — not the whole pipeline. Log a call, snooze two days, or tap through to the full deal.
              </p>
              <ul className="bf-tab-ul">
                <LiBullet>Stale deals surface automatically</LiBullet>
                <LiBullet>Log or snooze in one tap</LiBullet>
                <LiBullet>Stale deals resurface every morning</LiBullet>
              </ul>
            </div>
            <div className="bf-ui-panel" aria-label="Command Center preview">
              <div className="bf-ui-hdr">
                <span className="bf-ui-title">Today&apos;s Priorities</span>
                <span className="bf-cc-badge">8</span>
              </div>
              <CcRow dot="#F59E0B" name="Ben Aguilar" unit="Tivoli 6A" dev="Megaworld" detail="Site Visit Done" detailClass="bf-overdue" detailRest="Overdue 3 days" action="Send reservation form, discuss Pag-IBIG" />
              <CcRow dot="#60A5FA" name="Cora Mendoza" unit="Wind 9D" dev="DMCI" detail="Site Visit Sched." detailClass="bf-today" detailRest="10:00 AM today" action="Confirm visit, bring unit floor plan" />
              <CcRow dot="#A855F7" name="Maria Santos" unit="Shore 12B" dev="SMDC" detail="Site Visit Done" detailClass="bf-warn" detailRest="3 documents missing" action="Chase Proof of Income and TIN cert" />
            </div>
          </div>
        )}

        {/* ── Documents ── */}
        {activeTab === "docs" && (
          <div
            id="tabpanel-docs"
            role="tabpanel"
            aria-labelledby="tab-docs"
            className="bf-tab-pane"
          >
            <div>
              <p className="bf-tab-label">Documents</p>
              <h3 className="bf-tab-h3">Know what&apos;s missing<br />before the bank asks.</h3>
              <p className="bf-tab-body">
                Each deal gets a checklist matched to its financing type — bank loan, Pag-IBIG, or in-house. Tap to cycle a document from Requested to Received.
              </p>
              <ul className="bf-tab-ul">
                <LiBullet>Checklist auto-matches financing type</LiBullet>
                <LiBullet>BIR CWT, TIN, and Pag-IBIG docs included</LiBullet>
                <LiBullet>Expiry alerts for time-sensitive documents</LiBullet>
              </ul>
            </div>
            <div className="bf-ui-panel" aria-label="Document tracker preview">
              <div className="bf-ui-hdr">
                <span className="bf-ui-title">Document Tracker</span>
                <span className="bf-ui-action">Show missing only</span>
              </div>
              <div className="bf-doc-progress">
                <span className="bf-doc-bar-txt">1 of 6 received</span>
                <div className="bf-doc-bar-bg"><div className="bf-doc-bar-fill" style={{ width: "16.6%" }} /></div>
              </div>
              {[
                { name: "Birth Certificate (PSA copy)",      chip: "Received",      cls: "bf-chip-received" },
                { name: "Proof of Income (last 3 months)",   chip: "Requested",     cls: "bf-chip-requested" },
                { name: "TIN Certificate",                   chip: "Not Requested", cls: "bf-chip-missing" },
                { name: "Government-Issued ID (2 copies)",   chip: "Not Requested", cls: "bf-chip-missing" },
                { name: "Pag-IBIG MDF",                      chip: "Not Requested", cls: "bf-chip-missing" },
                { name: "BIR Form 2316",                     chip: "Not Requested", cls: "bf-chip-missing" },
              ].map((d) => (
                <div key={d.name} className="bf-doc-row">
                  <span className="bf-doc-name">{d.name}</span>
                  <span className={`bf-doc-chip ${d.cls}`}>{d.chip}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Commission ── */}
        {activeTab === "commission" && (
          <div
            id="tabpanel-commission"
            role="tabpanel"
            aria-labelledby="tab-commission"
            className="bf-tab-pane"
          >
            <div>
              <p className="bf-tab-label">Commission</p>
              <h3 className="bf-tab-h3">Your number, before<br />you shake hands.</h3>
              <p className="bf-tab-body">
                Developer rate, co-broker split, BIR CWT, and VAT — factored in real time. Export a PDF for tax filing.
              </p>
              <ul className="bf-tab-ul">
                <LiBullet>Developer presets — DMCI 5%, Megaworld 5%, etc.</LiBullet>
                <LiBullet>BIR CWT toggle at 10% or 5%</LiBullet>
                <LiBullet>Export PDF for BIR tax filing</LiBullet>
              </ul>
            </div>
            <div className="bf-ui-panel" aria-label="Commission calculator preview">
              <div className="bf-ui-hdr">
                <span className="bf-ui-title">Commission Calculator</span>
                <span className="bf-ui-action">↓ Export PDF</span>
              </div>
              <div className="bf-calc-field">
                <p className="bf-calc-lbl">Unit Price (₱)</p>
                <p className="bf-calc-val">₱ 3,100,000</p>
              </div>
              <div className="bf-calc-grid">
                <div className="bf-calc-field"><p className="bf-calc-lbl">Dev Rate (%)</p><p className="bf-calc-val">5 %</p></div>
                <div className="bf-calc-field"><p className="bf-calc-lbl">Co-Broker Split</p><p className="bf-calc-val">0 %</p></div>
              </div>
              <div className="bf-calc-row"><span className="bf-calc-row-lbl">Gross Commission</span><span className="bf-calc-row-val">₱ 155,000</span></div>
              <div className="bf-calc-row"><span className="bf-calc-row-lbl">BIR CWT Withheld</span><span className="bf-calc-row-val" style={{ color: "#9CA3AF" }}>—</span></div>
              <div className="bf-calc-row bf-calc-takehome">
                <span className="bf-calc-row-lbl">Your Take-Home</span>
                <span className="bf-calc-row-val">₱ 155,000</span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ── Final CTA ────────────────────────────────────────────────────────── */}
      <section className="bf-cta-section" aria-label="Sign up">
        <h2 className="bf-cta-h2">Every deal moves.<br />Nothing gets lost.</h2>
        <p className="bf-cta-sub">Free during beta. Pricing announced before launch.</p>
        <Link href="/auth/otp" className="bf-cta-btn">Join the beta — free</Link>
      </section>

      {/* ── Footer ──────────────────────────────────────────────────────────── */}
      <footer className="bf-footer" role="contentinfo">
        <Link href="/" className="bf-footer-brand" aria-label="BrokerFlow home">
          <span className="bf-footer-mark">
            <LogoMark size={14} />
          </span>
          <span className="bf-footer-name">BrokerFlow</span>
        </Link>
        <span className="bf-footer-copy">© {new Date().getFullYear()} BrokerFlow. All rights reserved.</span>
        <nav className="bf-footer-links" aria-label="Legal">
          {LEGAL.map((l) => <Link key={l.label} href={l.href}>{l.label}</Link>)}
        </nav>
      </footer>
    </>
  );
}
