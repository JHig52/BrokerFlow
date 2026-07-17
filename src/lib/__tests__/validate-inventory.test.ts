import { describe, it, expect } from "vitest";
import { pickProjectFields, pickLotCategoryFields, pickDealFields } from "../validate";

describe("pickProjectFields", () => {
  it("accepts developer and name, trims whitespace", () => {
    const { fields, error } = pickProjectFields({ developer: " SMDC ", name: " Shore Residences " });
    expect(error).toBeNull();
    expect(fields).toEqual({ developer: "SMDC", name: "Shore Residences" });
  });

  it("rejects missing name", () => {
    const { error } = pickProjectFields({ developer: "SMDC" });
    expect(error).toBe("name is required");
  });

  it("rejects missing developer", () => {
    const { error } = pickProjectFields({ name: "Shore Residences" });
    expect(error).toBe("developer is required");
  });

  it("accepts optional location", () => {
    const { fields, error } = pickProjectFields({ developer: "SMDC", name: "Shore Residences", location: "Pasay" });
    expect(error).toBeNull();
    expect(fields.location).toBe("Pasay");
  });
});

describe("pickLotCategoryFields", () => {
  it("accepts label, property_type, total_count", () => {
    const { fields, error } = pickLotCategoryFields({
      label: "1BR Corner Unit", property_type: "condo", total_count: 12,
    });
    expect(error).toBeNull();
    expect(fields).toEqual({ label: "1BR Corner Unit", property_type: "condo", total_count: 12 });
  });

  it("rejects missing label", () => {
    const { error } = pickLotCategoryFields({ property_type: "condo", total_count: 5 });
    expect(error).toBe("label is required");
  });

  it("rejects invalid property_type", () => {
    const { error } = pickLotCategoryFields({ label: "X", property_type: "spaceship", total_count: 1 });
    expect(error).toBe("Invalid property_type");
  });

  it("rejects negative total_count", () => {
    const { error } = pickLotCategoryFields({ label: "X", property_type: "condo", total_count: -1 });
    expect(error).toBe("total_count must be a non-negative integer");
  });

  it("accepts lot_area_sqm and price_per_sqm as numbers", () => {
    const { fields, error } = pickLotCategoryFields({
      label: "100sqm Lot", property_type: "lot_only", total_count: 4,
      lot_area_sqm: 100, price_per_sqm: 25000,
    });
    expect(error).toBeNull();
    expect(fields.lot_area_sqm).toBe(100);
    expect(fields.price_per_sqm).toBe(25000);
  });
});

describe("pickDealFields — lot_category_id", () => {
  it("accepts a valid UUID", () => {
    const { fields, error } = pickDealFields({
      buyer_name: "Jane Doe",
      lot_category_id: "550e8400-e29b-41d4-a716-446655440000",
    });
    expect(error).toBeNull();
    expect(fields.lot_category_id).toBe("550e8400-e29b-41d4-a716-446655440000");
  });

  it("accepts null to unlink", () => {
    const { fields, error } = pickDealFields({ buyer_name: "Jane Doe", lot_category_id: null });
    expect(error).toBeNull();
    expect(fields.lot_category_id).toBeNull();
  });

  it("rejects a non-UUID string", () => {
    const { error } = pickDealFields({ buyer_name: "Jane Doe", lot_category_id: "not-a-uuid" });
    expect(error).toBe("lot_category_id must be a valid UUID");
  });
});
