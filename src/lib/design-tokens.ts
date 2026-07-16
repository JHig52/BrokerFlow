import type { StageId } from "@/types/deals";

/**
 * TS mirror of the corrected design tokens in `src/app/globals.css`.
 * globals.css is the runtime source of truth; this module exists so the
 * contrast tests (F-03 / F-04) can assert the exact values as executable
 * WCAG AA checks. If a value changes in globals.css it MUST change here too —
 * the test suite is the drift alarm.
 */

/** F-03 — semantic *text* role tokens, AA-passing on their tinted backgrounds. */
export const SEMANTIC_TEXT_TOKENS: Record<string, { text: string; bg: string }> = {
  success: { text: "#15803D", bg: "#F0FDF4" }, // --ds-success-text on --ds-success-bg
  warning: { text: "#B45309", bg: "#FFFBEB" }, // --ds-warning-text on --ds-warning-bg
  danger:  { text: "#B91C1C", bg: "#FEF2F2" }, // --ds-danger-text  on --ds-danger-bg
  info:    { text: "#0369A1", bg: "#F0F9FF" }, // --ds-info-text    on --ds-info-bg
  gold:    { text: "#8A6A08", bg: "#FEF7E0" }, // --ds-gold-text    on --ds-gold-bg
};

/** F-03 — darkened subtle text (was #747686, failed AA on soft/medium). */
export const DS_TEXT_SUBTLE = "#565766";
export const DS_BG_SOFT = "#FAFBFC";
export const DS_BG_MEDIUM = "#F2F2F5";

/**
 * F-04 — stage dot colors, stage-id-matched names, ≥3:1 on white with real
 * hue + luminance separation. CSS vars are `--stage-<id>`.
 */
export const STAGE_TOKENS: Record<StageId, string> = {
  new_lead:             "#64748B", // slate-500
  site_visit_scheduled: "#0284C7", // sky-600
  site_visit_done:      "#0D9488", // teal-600
  reservation_fee_paid: "#4F46E5", // indigo-600
  cts_signed:           "#A21CAF", // fuchsia-700
  loan_financing:       "#D97706", // amber-600
  rfo:                  "#E11D48", // rose-600
  turned_over:          "#16A34A", // green-600
};

/** CSS var name for a stage's dot color. */
export function stageVar(stage: StageId): string {
  return `var(--stage-${stage})`;
}
