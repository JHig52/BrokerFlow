import { describe, it, expect } from "vitest";
import { contrastRatio } from "../color";
import {
  SEMANTIC_TEXT_TOKENS,
  STAGE_TOKENS,
  DS_TEXT_SUBTLE,
  DS_BG_SOFT,
  DS_BG_MEDIUM,
} from "../design-tokens";

// WCAG 2.1 AA thresholds (Phase 4 findings F-03 / F-04)
const AA_SMALL_TEXT = 4.5;
const AA_NON_TEXT = 3.0;
const WHITE = "#FFFFFF";

describe("contrastRatio", () => {
  it("computes the canonical black-on-white ratio", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 1);
  });
  it("is symmetric", () => {
    expect(contrastRatio("#1E40AF", "#FFFFFF")).toBeCloseTo(
      contrastRatio("#FFFFFF", "#1E40AF"),
      6
    );
  });
});

describe("F-03 — semantic text tokens pass AA small-text on their tinted bg", () => {
  for (const [name, { text, bg }] of Object.entries(SEMANTIC_TEXT_TOKENS)) {
    it(`${name}: ${text} on ${bg} ≥ ${AA_SMALL_TEXT}:1`, () => {
      expect(contrastRatio(text, bg)).toBeGreaterThanOrEqual(AA_SMALL_TEXT);
    });
  }

  it(`subtle text ${DS_TEXT_SUBTLE} passes AA on soft + medium backgrounds`, () => {
    expect(contrastRatio(DS_TEXT_SUBTLE, DS_BG_SOFT)).toBeGreaterThanOrEqual(AA_SMALL_TEXT);
    expect(contrastRatio(DS_TEXT_SUBTLE, DS_BG_MEDIUM)).toBeGreaterThanOrEqual(AA_SMALL_TEXT);
  });
});

describe("F-04 — stage dot tokens pass 3:1 non-text contrast on white", () => {
  const ids = Object.keys(STAGE_TOKENS);

  it("covers all 8 pipeline stages with stage-id-matched names", () => {
    expect(ids).toEqual([
      "new_lead",
      "site_visit_scheduled",
      "site_visit_done",
      "reservation_fee_paid",
      "cts_signed",
      "loan_financing",
      "rfo",
      "turned_over",
    ]);
  });

  for (const [id, hex] of Object.entries(STAGE_TOKENS)) {
    it(`${id}: ${hex} ≥ ${AA_NON_TEXT}:1 on white`, () => {
      expect(contrastRatio(hex, WHITE)).toBeGreaterThanOrEqual(AA_NON_TEXT);
    });
  }

  it("prints the contrast table (evidence)", () => {
    const rows = Object.entries(STAGE_TOKENS).map(
      ([id, hex]) => `${id.padEnd(22)} ${hex}  ${contrastRatio(hex, WHITE).toFixed(2)}:1`
    );
    const semantic = Object.entries(SEMANTIC_TEXT_TOKENS).map(
      ([name, { text, bg }]) =>
        `${name.padEnd(22)} ${text} on ${bg}  ${contrastRatio(text, bg).toFixed(2)}:1`
    );
    // eslint-disable-next-line no-console
    console.log(["— stage dots on white —", ...rows, "— semantic text —", ...semantic].join("\n"));
    expect(rows).toHaveLength(8);
  });
});
