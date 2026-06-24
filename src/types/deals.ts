export type StageId =
  | "new_lead"
  | "site_visit_scheduled"
  | "site_visit_done"
  | "reservation_fee_paid"
  | "cts_signed"
  | "loan_financing"
  | "rfo"
  | "turned_over";

export interface Stage {
  id: StageId;
  label: string;
  color: string; // tailwind bg color for column header
}

export const STAGES: Stage[] = [
  { id: "new_lead",               label: "New Lead",               color: "bg-gray-400" },
  { id: "site_visit_scheduled",   label: "Site Visit Scheduled",   color: "bg-blue-400" },
  { id: "site_visit_done",        label: "Site Visit Done",        color: "bg-indigo-400" },
  { id: "reservation_fee_paid",   label: "Reservation Fee Paid",   color: "bg-violet-500" },
  { id: "cts_signed",             label: "CTS Signed",             color: "bg-purple-500" },
  { id: "loan_financing",         label: "Loan / Financing",       color: "bg-orange-400" },
  { id: "rfo",                    label: "RFO",                    color: "bg-yellow-500" },
  { id: "turned_over",            label: "Turned Over",            color: "bg-green-500" },
];

export type PropertyType = "condo" | "house_lot" | "lot_only" | "commercial";

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  condo:       "Condo",
  house_lot:   "House & Lot",
  lot_only:    "Lot Only",
  commercial:  "Commercial",
};

export interface Deal {
  id: string;
  stage: StageId;
  clientName: string;
  property: string;
  developer: string;
  lastStageChange: string; // ISO — when the stage last changed; used for "days in stage"
  unitPrice?: number;      // PHP — for pipeline value totals
  propertyType?: PropertyType;
  updatedAt?: string;      // ISO — for sort-by-last-updated
  nextActionDate?: string | null;
}

export const PLACEHOLDER_DEALS: Deal[] = [
  { id: "d1",  stage: "new_lead",             clientName: "Jordan Smith",    property: "Unit 12B, Shore Residences",    developer: "SMDC",       lastStageChange: "2026-06-09" },
  { id: "d2",  stage: "new_lead",             clientName: "Jose Reyes",      property: "Lot 5, Block 3, Vermosa",       developer: "Ayala Land", lastStageChange: "2026-06-08" },
  { id: "d3",  stage: "new_lead",             clientName: "Ana Lim",         property: "Unit 8A, Grass Residences",     developer: "SMDC",       lastStageChange: "2026-06-07" },
  { id: "d4",  stage: "site_visit_scheduled", clientName: "Ramon Cruz",      property: "Unit 3F, Mezza II",             developer: "SMDC",       lastStageChange: "2026-06-08" },
  { id: "d5",  stage: "site_visit_scheduled", clientName: "Luz Villanueva",  property: "Lot 12, Woodlands",             developer: "DMCI",       lastStageChange: "2026-06-06" },
  { id: "d6",  stage: "site_visit_done",      clientName: "Pedro Ocampo",    property: "Unit 21C, Alea Residences",     developer: "Filinvest",  lastStageChange: "2026-06-05" },
  { id: "d7",  stage: "site_visit_done",      clientName: "Cora Mendoza",    property: "Unit 9D, Wind Residences",      developer: "DMCI",       lastStageChange: "2026-06-04" },
  { id: "d8",  stage: "reservation_fee_paid", clientName: "Tony Bautista",   property: "Unit 14B, Bloom Residences",    developer: "Megaworld",  lastStageChange: "2026-06-03" },
  { id: "d9",  stage: "reservation_fee_paid", clientName: "Nelia Castillo",  property: "Lot 7, Suntrust Shanata",       developer: "Suntrust",   lastStageChange: "2026-06-01" },
  { id: "d10", stage: "cts_signed",           clientName: "Ben Aguilar",     property: "Unit 6A, Tivoli Garden",        developer: "Megaworld",  lastStageChange: "2026-05-28" },
  { id: "d11", stage: "loan_financing",       clientName: "Clara Dela Cruz", property: "Unit 2C, The Trion Towers",     developer: "Megaworld",  lastStageChange: "2026-05-20" },
  { id: "d12", stage: "loan_financing",       clientName: "Ryan Flores",     property: "Lot 3, Lancaster New City",     developer: "Filinvest",  lastStageChange: "2026-05-15" },
  { id: "d13", stage: "rfo",                  clientName: "Grace Navarro",   property: "Unit 18A, Jazz Residences",     developer: "SMDC",       lastStageChange: "2026-04-10" },
  { id: "d14", stage: "turned_over",          clientName: "Mark Tan",        property: "Unit 5B, Sail Residences",      developer: "SMDC",       lastStageChange: "2026-03-01" },
];
