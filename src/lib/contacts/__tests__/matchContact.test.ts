import { describe, it, expect } from "vitest";
import { normalizePhone, findMatchingContact } from "../matchContact";

describe("normalizePhone", () => {
  it("converts a leading 0 to 63", () => {
    expect(normalizePhone("09171234567")).toBe("639171234567");
  });

  it("passes through an already-63-prefixed number", () => {
    expect(normalizePhone("639171234567")).toBe("639171234567");
  });

  it("adds 63 to a bare 9-prefixed number", () => {
    expect(normalizePhone("9171234567")).toBe("639171234567");
  });

  it("strips a leading + and other non-digits", () => {
    expect(normalizePhone("+63 917 123 4567")).toBe("639171234567");
  });
});

describe("findMatchingContact", () => {
  const contacts = [
    { id: "c1", phone: "+63 917 123 4567" },
    { id: "c2", phone: "09181234567" },
    { id: "c3", phone: null },
  ];

  it("finds a contact whose normalized phone matches", () => {
    expect(findMatchingContact("9171234567", contacts)).toBe("c1");
  });

  it("returns null when no phone is given", () => {
    expect(findMatchingContact(null, contacts)).toBeNull();
  });

  it("returns null when no contact matches", () => {
    expect(findMatchingContact("639991234567", contacts)).toBeNull();
  });

  it("skips contacts with a null phone", () => {
    expect(findMatchingContact("", [{ id: "c3", phone: null }])).toBeNull();
  });
});
