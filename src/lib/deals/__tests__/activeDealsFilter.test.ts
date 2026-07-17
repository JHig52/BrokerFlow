import { describe, it, expect } from "vitest";
import { applyActiveDealsFilter } from "../activeDealsFilter";

function fakeQuery(calls: Array<[string, unknown]>) {
  const query = {
    is(column: string, value: null) {
      calls.push([column, value]);
      return query;
    },
  };
  return query;
}

describe("applyActiveDealsFilter", () => {
  it("excludes soft-deleted and archived rows", () => {
    const calls: Array<[string, unknown]> = [];
    applyActiveDealsFilter(fakeQuery(calls));

    expect(calls).toContainEqual(["deleted_at", null]);
    expect(calls).toContainEqual(["archived_at", null]);
  });
});
