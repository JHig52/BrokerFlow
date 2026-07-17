import { describe, it, expect } from "vitest";
import { computeAvailability, RESERVING_STAGES, SOLD_STAGE } from "../availability";

describe("computeAvailability", () => {
  it("subtracts reserved and sold from total", () => {
    expect(computeAvailability(10, 3, 2)).toEqual({ available: 5, reserved: 3, sold: 2 });
  });

  it("never goes negative when reserved+sold exceeds total (over-committed category)", () => {
    expect(computeAvailability(2, 3, 1)).toEqual({ available: 0, reserved: 3, sold: 1 });
  });

  it("all units available when nothing is reserved or sold", () => {
    expect(computeAvailability(5, 0, 0)).toEqual({ available: 5, reserved: 0, sold: 0 });
  });
});

describe("RESERVING_STAGES", () => {
  it("covers reservation_fee_paid through rfo, excluding turned_over", () => {
    expect(RESERVING_STAGES).toEqual([
      "reservation_fee_paid", "cts_signed", "loan_financing", "rfo",
    ]);
  });
});

describe("SOLD_STAGE", () => {
  it("is turned_over", () => {
    expect(SOLD_STAGE).toBe("turned_over");
  });
});
