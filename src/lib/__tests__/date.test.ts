import { describe, it, expect } from "vitest";
import { isLocalDateDueOrPast, parseLocalDate } from "../date";

function localMidnight(y: number, m: number, d: number): Date {
  const dt = new Date(y, m - 1, d);
  dt.setHours(0, 0, 0, 0);
  return dt;
}

describe("parseLocalDate", () => {
  it("constructs a local-time date, not UTC midnight", () => {
    const dt = parseLocalDate("2026-07-17");
    // getFullYear/Month/Date read in LOCAL time — must match the input regardless of TZ
    expect(dt.getFullYear()).toBe(2026);
    expect(dt.getMonth()).toBe(6); // 0-indexed
    expect(dt.getDate()).toBe(17);
  });
});

describe("isLocalDateDueOrPast", () => {
  it("treats today's date-string as due (PH local midnight, not UTC midnight)", () => {
    // The bug: new Date("2026-07-17") = UTC midnight = 08:00 PH local.
    // At local midnight (00:00 PH), 08:00 > 00:00, so the condition was FALSE.
    // The fix: new Date(2026, 6, 17) = local midnight = 00:00 PH → TRUE.
    const today = localMidnight(2026, 7, 17);
    expect(isLocalDateDueOrPast("2026-07-17", today)).toBe(true);
  });

  it("treats a past date as overdue", () => {
    const today = localMidnight(2026, 7, 17);
    expect(isLocalDateDueOrPast("2026-07-16", today)).toBe(true);
  });

  it("treats a future date as not due", () => {
    const today = localMidnight(2026, 7, 17);
    expect(isLocalDateDueOrPast("2026-07-18", today)).toBe(false);
  });

  it("treats same-day dates as equal regardless of host timezone", () => {
    // Both sides built with local-time constructors — no TZ drift possible.
    const today = localMidnight(2026, 1, 1);
    expect(isLocalDateDueOrPast("2026-01-01", today)).toBe(true);
  });
});
