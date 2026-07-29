/**
 * The centavo -> peso boundary.
 *
 * `deals.unit_price` is a bigint of CENTAVOS in Postgres and pesos in the UI.
 * A regression here is a silent 100x money error on every price an agent sees,
 * which is why it gets its own test rather than riding along in a page test.
 */
import { describe, it, expect } from "vitest";
import { mapDealRow, CENTAVOS_PER_PESO, type PipelineDealRow } from "../mapDealRow";

const row = (over: Partial<PipelineDealRow> = {}): PipelineDealRow => ({
  id: "d1",
  stage: "new_lead",
  buyer_name: "Maria Santos",
  project: "Trava",
  developer: "Greenfield",
  unit_no: "12B",
  unit_price: null,
  updated_at: "2026-07-01T00:00:00.000Z",
  last_stage_change: "2026-07-02T00:00:00.000Z",
  contact_id: null,
  ...over,
});

describe("mapDealRow — centavo/peso boundary", () => {
  it("divides centavos by exactly 100", () => {
    expect(CENTAVOS_PER_PESO).toBe(100);
    // ₱41,342,342.00 as stored in the live database.
    expect(mapDealRow(row({ unit_price: 4134234200 })).unitPrice).toBe(41342342);
  });

  it("keeps sub-peso precision rather than truncating", () => {
    // 12,345 centavos = ₱123.45 — must not become 123.
    expect(mapDealRow(row({ unit_price: 12345 })).unitPrice).toBe(123.45);
  });

  it("handles bigint values arriving as strings", () => {
    // Postgres bigint can serialise as a string over PostgREST.
    expect(mapDealRow(row({ unit_price: "4134234200" })).unitPrice).toBe(41342342);
  });

  it("does not confuse pesos for centavos at realistic magnitudes", () => {
    // A ₱3.5M unit is 350_000_000 centavos. If someone drops the divide, this
    // renders as ₱350,000,000 — a 100x overstatement.
    const mapped = mapDealRow(row({ unit_price: 350_000_000 }));
    expect(mapped.unitPrice).toBe(3_500_000);
    expect(mapped.unitPrice).not.toBe(350_000_000);
  });

  it("maps a null price to undefined", () => {
    expect(mapDealRow(row({ unit_price: null })).unitPrice).toBeUndefined();
  });

  it("maps a zero price to undefined, not 0", () => {
    // Documents current behaviour: the mapper uses a truthiness check, so 0
    // centavos is indistinguishable from "no price set". Harmless today (no ₱0
    // deals exist) but it is a real edge if free/TBD units are ever entered.
    expect(mapDealRow(row({ unit_price: 0 })).unitPrice).toBeUndefined();
  });
});

describe("mapDealRow — lossy field collapse", () => {
  it("joins unit_no and project into one property string", () => {
    expect(mapDealRow(row()).property).toBe("12B · Trava");
  });

  it("omits the separator when a part is missing", () => {
    expect(mapDealRow(row({ unit_no: null })).property).toBe("Trava");
    expect(mapDealRow(row({ project: null })).property).toBe("12B");
  });

  it("falls back from last_stage_change to updated_at", () => {
    expect(mapDealRow(row({ last_stage_change: null })).lastStageChange).toBe(
      "2026-07-01T00:00:00.000Z"
    );
  });
});
