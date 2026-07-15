import { describe, it, expect } from "vitest";
import { STAGES } from "@/types/deals";
import { STAGE_TOKENS, stageVar } from "@/lib/design-tokens";
import { stageDotColor } from "../StageDot";

describe("StageDot stage map (F-04 — exhaustive, fails CI on a missing stage)", () => {
  it("resolves a color var for every StageId in STAGES", () => {
    for (const { id } of STAGES) {
      expect(stageDotColor(id)).toBe(`var(--stage-${id})`);
      expect(STAGE_TOKENS[id]).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });

  it("has no extra stage tokens beyond STAGES", () => {
    expect(Object.keys(STAGE_TOKENS).sort()).toEqual(STAGES.map((s) => s.id).sort());
  });

  it("stageVar matches the CSS custom-property convention", () => {
    expect(stageVar("new_lead")).toBe("var(--stage-new_lead)");
  });
});
