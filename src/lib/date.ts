/**
 * Parse a YYYY-MM-DD date string as a local calendar date.
 *
 * `new Date("YYYY-MM-DD")` parses as UTC midnight, which is 08:00 in the
 * Philippines (UTC+8). Comparing that against local midnight makes today's
 * due deals appear "not yet overdue" until 08:00 PH time — the orange dot
 * on the pipeline card never fires for the entire PH user base for that day.
 */
export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** True when a YYYY-MM-DD string falls on or before the given local-date boundary. */
export function isLocalDateDueOrPast(dateStr: string, localToday: Date): boolean {
  return parseLocalDate(dateStr) <= localToday;
}
