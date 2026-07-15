import { describe, expect, it } from "vitest";
import { computeCommission } from "../commission";

describe("computeCommission", () => {
  it("applies the fixed calculation order gross → co-broker → CWT → VAT on a known fixture", () => {
    const result = computeCommission({
      unitPrice: 4_800_000,
      devRate: 5,
      coBrokerSplit: 20,
      cwtEnabled: true,
      cwtRate: 10,
      vatLiable: true,
    });

    // gross = 4,800,000 * 5% = 240,000
    expect(result.grossCommission).toBeCloseTo(240_000, 6);
    // co-broker share = 240,000 * 20% = 48,000
    expect(result.coBrokerShare).toBeCloseTo(48_000, 6);
    // agent gross = 240,000 - 48,000 = 192,000
    expect(result.agentGross).toBeCloseTo(192_000, 6);
    // CWT = 192,000 * 10% = 19,200 (deducted from agent gross, not developer gross)
    expect(result.cwtDeduction).toBeCloseTo(19_200, 6);
    // after CWT = 192,000 - 19,200 = 172,800; VAT = 172,800 * 12/112
    expect(result.vatDeduction).toBeCloseTo(172_800 * (0.12 / 1.12), 6);
    // net = after CWT - VAT
    const expectedNet = 172_800 - 172_800 * (0.12 / 1.12);
    expect(result.agentNet).toBeCloseTo(expectedNet, 6);
    // total deductions = co-broker + CWT + VAT
    expect(result.totalDeductions).toBeCloseTo(48_000 + 19_200 + 172_800 * (0.12 / 1.12), 6);
    // effective rate = round(totalDeductions / grossCommission * 100)
    expect(result.effRate).toBe(36);
  });

  it("returns zeros and a 0% effective rate when unit price is 0", () => {
    const result = computeCommission({
      unitPrice: 0,
      devRate: 5,
      coBrokerSplit: 0,
      cwtEnabled: false,
      cwtRate: 10,
      vatLiable: false,
    });
    expect(result.grossCommission).toBe(0);
    expect(result.agentNet).toBe(0);
    expect(result.effRate).toBe(0);
  });

  it("skips CWT/VAT deductions entirely when their toggles are off", () => {
    const result = computeCommission({
      unitPrice: 1_000_000,
      devRate: 5,
      coBrokerSplit: 0,
      cwtEnabled: false,
      cwtRate: 10,
      vatLiable: false,
    });
    expect(result.cwtDeduction).toBe(0);
    expect(result.vatDeduction).toBe(0);
    expect(result.agentNet).toBeCloseTo(50_000, 6);
  });
});
