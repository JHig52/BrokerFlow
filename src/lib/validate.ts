/**
 * Lightweight request-body validation + column whitelisting.
 * API routes write with the service-role client (bypassing RLS),
 * so nothing from a request body may reach the DB unchecked.
 */
import { STAGES, type StageId } from "@/types/deals";

const STAGE_IDS = new Set<string>(STAGES.map((s) => s.id));
const FINANCING_TYPES = new Set(["bank_loan", "in_house", "pagibig"]);
const INVENTORY_STATUSES = new Set(["available", "reserved", "sold", "for_lease"]);
const INVENTORY_PROPERTY_TYPES = new Set(["condo", "lot", "house_lot", "commercial_lot", "commercial_building"]);
const PROPERTY_TYPES = new Set(["condo", "house_lot", "lot_only", "commercial"]);
const LOT_CLASSIFICATIONS = new Set(["residential", "commercial", "industrial"]);
const LOT_CATEGORY_PROPERTY_TYPES = new Set(["condo", "house_lot", "lot_only", "commercial"]);

export function isStageId(v: unknown): v is StageId {
  return typeof v === "string" && STAGE_IDS.has(v);
}

type Result = { fields: Record<string, unknown>; error: string | null };

function takeString(
  out: Record<string, unknown>,
  body: Record<string, unknown>,
  key: string,
  maxLen = 500
): string | null {
  if (!(key in body)) return null;
  const v = body[key];
  if (v === null || v === "") {
    out[key] = null;
    return null;
  }
  if (typeof v !== "string") return `${key} must be a string`;
  if (v.length > maxLen) return `${key} exceeds ${maxLen} characters`;
  out[key] = v.trim();
  return null;
}

function takeMoney(
  out: Record<string, unknown>,
  body: Record<string, unknown>,
  key: string
): string | null {
  if (!(key in body)) return null;
  const v = body[key];
  if (v === null) {
    out[key] = null;
    return null;
  }
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0) {
    return `${key} must be a non-negative number`;
  }
  out[key] = Math.round(v);
  return null;
}

/**
 * Whitelist + validate deal fields from a request body.
 * Only columns an agent may legitimately write are accepted —
 * user_id, snoozed_until, timestamps etc. are never taken from the client.
 */
export function pickDealFields(
  body: unknown,
  opts: { requireBuyerName?: boolean } = {}
): Result {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { fields: {}, error: "Request body must be a JSON object" };
  }
  const b = body as Record<string, unknown>;
  const out: Record<string, unknown> = {};

  for (const key of [
    "buyer_name", "buyer_phone", "buyer_alt_phone", "buyer_email",
    "buyer_address", "buyer_occupation",
    "developer", "project", "unit_type", "unit_no", "floor_level",
    // New property-type-specific string fields
    "tower_name", "block_no", "tct_cct",
  ]) {
    const err = takeString(out, b, key);
    if (err) return { fields: {}, error: err };
  }

  const notesErr = takeString(out, b, "notes", 5000);
  if (notesErr) return { fields: {}, error: notesErr };

  for (const key of ["unit_price", "reservation_fee", "price_per_sqm"]) {
    const err = takeMoney(out, b, key);
    if (err) return { fields: {}, error: err };
  }

  // Numeric area fields (sqm — stored as numeric, not centavos)
  for (const key of ["lot_area_sqm", "floor_area_sqm"]) {
    if (!(key in b)) continue;
    const v = b[key];
    if (v === null) { out[key] = null; continue; }
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0)
      return { fields: {}, error: `${key} must be a non-negative number` };
    out[key] = v;
  }

  // Integer fields
  for (const key of ["bedrooms", "bathrooms", "storeys"]) {
    if (!(key in b)) continue;
    const v = b[key];
    if (v === null) { out[key] = null; continue; }
    if (typeof v !== "number" || !Number.isInteger(v) || v < 0)
      return { fields: {}, error: `${key} must be a non-negative integer` };
    out[key] = v;
  }

  // Boolean fields
  for (const key of ["parking_included", "corner_lot"]) {
    if (!(key in b)) continue;
    const v = b[key];
    if (v === null) { out[key] = null; continue; }
    if (typeof v !== "boolean") return { fields: {}, error: `${key} must be a boolean` };
    out[key] = v;
  }

  if ("stage" in b) {
    if (!isStageId(b.stage)) return { fields: {}, error: "Invalid stage" };
    out.stage = b.stage;
  }

  if ("property_type" in b) {
    if (b.property_type === null || b.property_type === "") out.property_type = null;
    else if (typeof b.property_type === "string" && PROPERTY_TYPES.has(b.property_type))
      out.property_type = b.property_type;
    else return { fields: {}, error: "Invalid property_type" };
  }

  if ("lot_classification" in b) {
    if (b.lot_classification === null || b.lot_classification === "") out.lot_classification = null;
    else if (typeof b.lot_classification === "string" && LOT_CLASSIFICATIONS.has(b.lot_classification))
      out.lot_classification = b.lot_classification;
    else return { fields: {}, error: "Invalid lot_classification" };
  }

  if ("financing_type" in b) {
    if (b.financing_type === null || b.financing_type === "") out.financing_type = null;
    else if (typeof b.financing_type === "string" && FINANCING_TYPES.has(b.financing_type))
      out.financing_type = b.financing_type;
    else return { fields: {}, error: "Invalid financing_type" };
  }

  if ("checked_docs" in b) {
    if (!Array.isArray(b.checked_docs) || !b.checked_docs.every((d) => typeof d === "string"))
      return { fields: {}, error: "checked_docs must be an array of strings" };
    out.checked_docs = b.checked_docs;
  }

  if ("contact_id" in b) {
    if (b.contact_id === null) { out.contact_id = null; }
    else if (typeof b.contact_id === "string" && /^[0-9a-f-]{36}$/.test(b.contact_id))
      out.contact_id = b.contact_id;
    else return { fields: {}, error: "contact_id must be a valid UUID" };
  }

  if ("lot_category_id" in b) {
    if (b.lot_category_id === null) { out.lot_category_id = null; }
    else if (typeof b.lot_category_id === "string" && /^[0-9a-f-]{36}$/.test(b.lot_category_id))
      out.lot_category_id = b.lot_category_id;
    else return { fields: {}, error: "lot_category_id must be a valid UUID" };
  }

  if (opts.requireBuyerName) {
    if (typeof out.buyer_name !== "string" || out.buyer_name.length === 0)
      return { fields: {}, error: "buyer_name is required" };
  }

  return { fields: out, error: null };
}

/** Whitelist + validate inventory fields from a request body. */
export function pickInventoryFields(body: unknown): Result {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { fields: {}, error: "Request body must be a JSON object" };
  }
  const b = body as Record<string, unknown>;
  const out: Record<string, unknown> = {};

  for (const key of ["developer", "project_name", "unit_type", "floor_level",
                      "tower", "turnover_quarter", "parking_slots", "view",
                      "storeys", "usage"]) {
    const err = takeString(out, b, key);
    if (err) return { fields: {}, error: err };
  }
  const notesErr = takeString(out, b, "notes", 5000);
  if (notesErr) return { fields: {}, error: notesErr };

  if ("price" in b && b.price !== null) {
    if (typeof b.price !== "number" || !Number.isFinite(b.price) || b.price < 0)
      return { fields: {}, error: "price must be a non-negative number" };
    out.price = Math.round(b.price * 100); // pesos → centavos
  }

  // Numeric fields stored as-is (PHP, not centavos)
  for (const key of ["unit_area_sqm", "price_per_sqm", "lot_area_sqm",
                      "floor_area_sqm", "road_frontage", "total_floor_area"]) {
    if (!(key in b)) continue;
    const v = b[key];
    if (v === null) { out[key] = null; continue; }
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0)
      return { fields: {}, error: `${key} must be a non-negative number` };
    out[key] = v;
  }

  // Integer fields
  for (const key of ["turnover_year", "bedrooms", "bathrooms", "num_floors"]) {
    if (!(key in b)) continue;
    const v = b[key];
    if (v === null) { out[key] = null; continue; }
    if (typeof v !== "number" || !Number.isInteger(v) || v < 0)
      return { fields: {}, error: `${key} must be a non-negative integer` };
    out[key] = v;
  }

  // Boolean fields
  for (const key of ["balcony", "corner_lot", "team_visible"]) {
    if (!(key in b)) continue;
    const v = b[key];
    if (v === null) { out[key] = null; continue; }
    if (typeof v !== "boolean") return { fields: {}, error: `${key} must be a boolean` };
    out[key] = v;
  }

  if ("status" in b) {
    if (typeof b.status !== "string" || !INVENTORY_STATUSES.has(b.status))
      return { fields: {}, error: "Invalid status" };
    out.status = b.status;
  }

  if ("property_type" in b) {
    if (b.property_type === null) { out.property_type = null; }
    else if (typeof b.property_type === "string" && INVENTORY_PROPERTY_TYPES.has(b.property_type))
      out.property_type = b.property_type;
    else return { fields: {}, error: "Invalid property_type" };
  }

  // photo_urls: array of public storage URLs — validate each is a https URL
  if ("photo_urls" in b) {
    if (b.photo_urls === null) {
      out.photo_urls = null;
    } else if (
      !Array.isArray(b.photo_urls) ||
      !b.photo_urls.every(
        (u) => typeof u === "string" && u.startsWith("https://") && u.length <= 1000
      )
    ) {
      return { fields: {}, error: "photo_urls must be an array of https URLs" };
    } else {
      out.photo_urls = b.photo_urls.slice(0, 10);
    }
  }

  if (typeof out.developer !== "string" || out.developer.length === 0)
    return { fields: {}, error: "developer is required" };
  if (typeof out.project_name !== "string" || out.project_name.length === 0)
    return { fields: {}, error: "project_name is required" };

  return { fields: out, error: null };
}

/** Whitelist + validate a project (top-level inventory grouping). */
export function pickProjectFields(body: unknown): Result {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { fields: {}, error: "Request body must be a JSON object" };
  }
  const b = body as Record<string, unknown>;
  const out: Record<string, unknown> = {};

  for (const key of ["developer", "name", "location"]) {
    const err = takeString(out, b, key);
    if (err) return { fields: {}, error: err };
  }

  if (typeof out.developer !== "string" || out.developer.length === 0) {
    return { fields: {}, error: "developer is required" };
  }
  if (typeof out.name !== "string" || out.name.length === 0) {
    return { fields: {}, error: "name is required" };
  }

  return { fields: out, error: null };
}

/** Whitelist + validate a lot category (size cut within a project). */
export function pickLotCategoryFields(body: unknown): Result {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { fields: {}, error: "Request body must be a JSON object" };
  }
  const b = body as Record<string, unknown>;
  const out: Record<string, unknown> = {};

  const labelErr = takeString(out, b, "label");
  if (labelErr) return { fields: {}, error: labelErr };
  if (typeof out.label !== "string" || out.label.length === 0) {
    return { fields: {}, error: "label is required" };
  }

  if ("property_type" in b) {
    if (typeof b.property_type !== "string" || !LOT_CATEGORY_PROPERTY_TYPES.has(b.property_type)) {
      return { fields: {}, error: "Invalid property_type" };
    }
    out.property_type = b.property_type;
  }

  if ("unit_type" in b) {
    const err = takeString(out, b, "unit_type");
    if (err) return { fields: {}, error: err };
  }

  for (const key of ["lot_area_sqm", "price_per_sqm"]) {
    if (!(key in b)) continue;
    const v = b[key];
    if (v === null) { out[key] = null; continue; }
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0) {
      return { fields: {}, error: `${key} must be a non-negative number` };
    }
    out[key] = v;
  }

  if ("base_price" in b) {
    const err = takeMoney(out, b, "base_price");
    if (err) return { fields: {}, error: err };
  }

  if ("total_count" in b) {
    const v = b.total_count;
    if (typeof v !== "number" || !Number.isInteger(v) || v < 0) {
      return { fields: {}, error: "total_count must be a non-negative integer" };
    }
    out.total_count = v;
  }

  return { fields: out, error: null };
}

/** Escape a user-supplied term for use inside a PostgREST .or()/ilike filter. */
export function sanitizeSearchTerm(q: string): string {
  // Commas and parens are PostgREST filter syntax; % and _ are LIKE wildcards.
  return q.replace(/[,()%_\\]/g, " ").trim().slice(0, 100);
}
