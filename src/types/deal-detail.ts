import type { StageId, PropertyType } from "./deals";

export type FinancingType = "bank_loan" | "in_house" | "pagibig";

export interface DocItem {
  id: string;
  label: string;
  required: boolean;
  deadline?: string; // ISO date
}

export const DOC_ITEMS: Record<FinancingType, DocItem[]> = {
  bank_loan: [
    { id: "valid_id_1",    label: "Valid Government ID (primary)",      required: true },
    { id: "valid_id_2",    label: "Valid Government ID (secondary)",    required: true },
    { id: "tin",           label: "TIN ID or Certificate",             required: true },
    { id: "poi",           label: "Proof of Income (latest payslip or ITR)", required: true },
    { id: "emp_cert",      label: "Certificate of Employment",         required: true },
    { id: "credit",        label: "Credit History / Bank Statement (3 mos)", required: true },
    { id: "birth_cert",    label: "Birth Certificate",                  required: false },
    { id: "marriage_cert", label: "Marriage Certificate (if married)",  required: false },
  ],
  in_house: [
    { id: "valid_id_1",    label: "Valid Government ID (primary)",      required: true },
    { id: "valid_id_2",    label: "Valid Government ID (secondary)",    required: true },
    { id: "tin",           label: "TIN ID or Certificate",             required: true },
    { id: "poi",           label: "Proof of Income",                   required: true },
    { id: "birth_cert",    label: "Birth Certificate",                  required: false },
    { id: "marriage_cert", label: "Marriage Certificate (if married)",  required: false },
  ],
  pagibig: [
    { id: "valid_id_1",    label: "Valid Government ID (primary)",      required: true },
    { id: "valid_id_2",    label: "Valid Government ID (secondary)",    required: true },
    { id: "tin",           label: "TIN ID or Certificate",             required: true },
    { id: "poi",           label: "Proof of Income (latest payslip or ITR)", required: true },
    { id: "pagibig_id",    label: "Gov't Program Membership ID",        required: true },
    { id: "pagibig_contrib","label": "Program Contribution Records (12 mos)", required: true },
    { id: "emp_cert",      label: "Certificate of Employment",         required: true },
    { id: "birth_cert",    label: "Birth Certificate",                  required: false },
    { id: "marriage_cert", label: "Marriage Certificate (if married)",  required: false },
  ],
};

export interface ActivityEntry {
  id: string;
  type: "stage_change" | "note" | "doc_received" | "call" | "site_visit" | "payment";
  text: string;
  at: string; // ISO datetime
  by?: string;
}

export interface DealContact {
  name: string;
  phone: string;
  altPhone?: string;
  email?: string;
  address?: string;
  occupation?: string;
}

export interface DealDetail {
  id: string;
  stage: StageId;
  lastStageChange: string; // ISO — for days-in-stage counter
  contact: DealContact;
  contactId?: string;
  developer: string;
  project: string;
  propertyType: PropertyType;
  unitType: string;
  floorLevel: string;
  unitNo: string;
  unitPrice: number; // PHP
  financingType: FinancingType;
  reservationFee?: number;
  checkedDocs: string[]; // doc item ids that are marked received
  activity: ActivityEntry[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
  // Condo
  towerName?: string;
  parkingIncluded?: boolean;
  // Shared area
  lotAreaSqm?: number;
  floorAreaSqm?: number;
  // House & Lot
  bedrooms?: number;
  bathrooms?: number;
  storeys?: number;
  // Lot Only
  pricePerSqm?: number; // PHP
  lotClassification?: string;
  cornerLot?: boolean;
  tctCct?: string;
  blockNo?: string;
}

export const PLACEHOLDER_DETAILS: DealDetail[] = [
  {
    id: "d1",
    stage: "new_lead",
    lastStageChange: "2026-06-09T00:00:00",
    propertyType: "condo",
    contact: {
      name: "Jordan Smith",
      phone: "+1 555 123 4567",
      altPhone: "+1 555 998 4321",
      email: "jordan.smith@gmail.com",
      address: "123 Main St, San Francisco, CA 94102",
      occupation: "Software Engineer, Tech Company",
    },
    developer: "SMDC",
    project: "Shore Residences",
    unitType: "1 Bedroom",
    floorLevel: "12th Floor",
    unitNo: "12B",
    unitPrice: 4_800_000,
    financingType: "bank_loan",
    reservationFee: 20_000,
    checkedDocs: ["valid_id_1", "tin"],
    notes: "Referred by Jun Reyes. Interested in 2BR as well if price drops. Best time to call: evenings after 7pm.",
    activity: [
      { id: "a1", type: "note",         text: "Initial inquiry via Facebook Marketplace",                     at: "2026-06-07T09:15:00", by: "You" },
      { id: "a2", type: "call",         text: "Called client — confirmed interest, discussed unit options",    at: "2026-06-07T14:30:00", by: "You" },
      { id: "a3", type: "doc_received", text: "Received: Valid Government ID (primary)",                      at: "2026-06-08T10:00:00", by: "You" },
      { id: "a4", type: "doc_received", text: "Received: TIN Certificate",                                    at: "2026-06-08T10:05:00", by: "You" },
      { id: "a5", type: "note",         text: "Client asked about gov't loan option, explained bank loan is better for their income level", at: "2026-06-09T08:00:00", by: "You" },
    ],
    createdAt: "2026-06-07T09:00:00",
    updatedAt: "2026-06-09T08:00:00",
  },
  {
    id: "d8",
    stage: "reservation_fee_paid",
    lastStageChange: "2026-06-03T00:00:00",
    propertyType: "condo",
    contact: {
      name: "Tony Bautista",
      phone: "+1 555 888 7766",
      email: "tony.bautista@yahoo.com",
      address: "45 Main Ave, Houston, TX 77002",
      occupation: "International Sales Manager",
    },
    developer: "Megaworld",
    project: "Bloom Residences",
    unitType: "Studio",
    floorLevel: "14th Floor",
    unitNo: "14B",
    unitPrice: 3_200_000,
    financingType: "in_house",
    reservationFee: 15_000,
    checkedDocs: ["valid_id_1", "valid_id_2", "tin", "poi"],
    activity: [
      { id: "b1", type: "stage_change", text: "Deal moved: New Lead → Site Visit Scheduled",                 at: "2026-05-15T10:00:00", by: "You" },
      { id: "b2", type: "site_visit",   text: "Site visit completed — client loved the unit",                at: "2026-05-20T14:00:00", by: "You" },
      { id: "b3", type: "stage_change", text: "Deal moved: Site Visit Done → Reservation Fee Paid",          at: "2026-06-03T11:30:00", by: "You" },
      { id: "b4", type: "payment",      text: "Reservation fee received: ₱15,000 (cash)",                   at: "2026-06-03T11:35:00", by: "You" },
      { id: "b5", type: "doc_received", text: "Received: Valid IDs (x2), TIN, Proof of Income",             at: "2026-06-04T09:00:00", by: "You" },
    ],
    createdAt: "2026-05-14T08:00:00",
    updatedAt: "2026-06-04T09:00:00",
  },
  {
    id: "d11",
    stage: "loan_financing",
    lastStageChange: "2026-05-20T00:00:00",
    propertyType: "condo",
    contact: {
      name: "Clara Dela Cruz",
      phone: "+1 555 555 2233",
      email: "clara.delacruz@gmail.com",
      address: "78 Oak Street, Denver, CO 80202",
      occupation: "Bank Manager, National Bank",
    },
    developer: "Megaworld",
    project: "The Trion Towers",
    unitType: "2 Bedroom",
    floorLevel: "2nd Floor",
    unitNo: "2C",
    unitPrice: 9_500_000,
    financingType: "bank_loan",
    reservationFee: 50_000,
    checkedDocs: ["valid_id_1", "valid_id_2", "tin", "poi", "emp_cert", "credit"],
    activity: [
      { id: "c1", type: "stage_change", text: "Deal moved: New Lead → Site Visit Scheduled",                 at: "2026-04-01T09:00:00", by: "You" },
      { id: "c2", type: "site_visit",   text: "Site visit at BGC showroom — client brought spouse",          at: "2026-04-10T11:00:00", by: "You" },
      { id: "c3", type: "stage_change", text: "Deal moved: Site Visit Done → Reservation Fee Paid",          at: "2026-04-18T14:00:00", by: "You" },
      { id: "c4", type: "payment",      text: "Reservation fee received: ₱50,000 (bank transfer)",          at: "2026-04-18T14:30:00", by: "You" },
      { id: "c5", type: "stage_change", text: "Deal moved: Reservation Fee Paid → CTS Signed",              at: "2026-04-30T10:00:00", by: "You" },
      { id: "c6", type: "stage_change", text: "Deal moved: CTS Signed → Loan / Financing",                  at: "2026-05-20T09:00:00", by: "You" },
      { id: "c7", type: "note",         text: "BPI loan application submitted. Approval window: 45 days. Deadline: July 4.", at: "2026-05-20T09:15:00", by: "You" },
    ],
    createdAt: "2026-03-28T08:00:00",
    updatedAt: "2026-05-20T09:15:00",
  },
];
