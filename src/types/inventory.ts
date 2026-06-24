export type InventoryStatus = "available" | "reserved" | "sold" | "for_lease";
export type InventoryUnitType =
  | "Studio"
  | "1BR"
  | "2BR"
  | "3BR"
  | "Penthouse"
  | "Commercial"
  | "Parking";

export type InventoryPropertyType =
  | "condo"
  | "lot"
  | "house_lot"
  | "commercial_lot"
  | "commercial_building";

export interface InventoryItem {
  id: string;
  developer: string;
  project_name: string;
  unit_type: InventoryUnitType | null;
  floor_level: string | null;
  unit_no: string | null;       // unit number (e.g., "1301" or "A-1301")
  price: number | null;        // centavos from DB
  status: InventoryStatus;
  notes: string | null;
  photo_urls: string[] | null; // public Supabase Storage URLs
  source: "manual" | "imported";
  last_updated: string;        // ISO
  created_at: string;          // ISO
  // extended (migration 011)
  property_type: InventoryPropertyType | null;
  tower: string | null;
  unit_area_sqm: number | null;
  price_per_sqm: number | null;   // PHP per sqm
  turnover_quarter: string | null;
  turnover_year: number | null;
  parking_slots: string | null;
  view: string | null;
  balcony: boolean | null;
  lot_area_sqm: number | null;
  floor_area_sqm: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  storeys: string | null;
  road_frontage: number | null;
  corner_lot: boolean | null;
  total_floor_area: number | null;
  num_floors: number | null;
  usage: string | null;
  // ownership + team visibility (migration 015)
  user_id: string;
  team_visible: boolean;
}
