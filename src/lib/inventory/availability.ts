import type { StageId } from "@/types/deals";

// A deal occupies its linked lot category's inventory from the moment the
// reservation fee is paid until it either falls through (deleted, archived,
// or dragged back to an earlier stage — handled by the caller's query, not
// here) or reaches turned_over. Availability is always computed from these
// two stage sets, never stored, so there is nothing to desync.
export const RESERVING_STAGES: StageId[] = [
  "reservation_fee_paid", "cts_signed", "loan_financing", "rfo",
];
export const SOLD_STAGE: StageId = "turned_over";

export function computeAvailability(
  totalCount: number,
  reservedCount: number,
  soldCount: number
): { available: number; reserved: number; sold: number } {
  return {
    available: Math.max(0, totalCount - reservedCount - soldCount),
    reserved: reservedCount,
    sold: soldCount,
  };
}
