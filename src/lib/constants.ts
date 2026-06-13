/** Shared business constants — keep in sync with supabase/functions/check-followups. */

/** A deal is considered stale after this many days without a stage change. */
export const STALE_FOLLOWUP_DAYS = 3;

/** ISO timestamp marking the stale cutoff (now − STALE_FOLLOWUP_DAYS). */
export function staleCutoffISO(): string {
  return new Date(Date.now() - STALE_FOLLOWUP_DAYS * 86400000).toISOString();
}

/** Per-deal plan charge in centavos (₱199). */
export const PER_DEAL_PRICE_CENTAVOS = 19900;
