import type { Deal, StageId } from "@/types/deals";

/**
 * Prices cross a unit boundary here and nowhere else on the pipeline path.
 *
 * Postgres stores `deals.unit_price` as a bigint in **centavos**. The UI shows
 * **pesos**. Every read that reaches the board must divide by exactly this, and
 * every write must multiply by it. Getting it wrong is a silent 100x money bug.
 */
export const CENTAVOS_PER_PESO = 100;

/** The subset of a `deals` row the pipeline board selects. */
export type PipelineDealRow = {
  id: string;
  stage: string;
  buyer_name: string | null;
  project: string | null;
  developer: string | null;
  unit_no: string | null;
  unit_price: number | string | null;
  updated_at: string | null;
  last_stage_change: string | null;
  contact_id: string | null;
};

/**
 * Map a database row onto the `Deal` view type used by the board.
 *
 * Deliberately lossy: `unit_no` and `project` collapse into one `property`
 * string, and centavos become pesos.
 */
export function mapDealRow(row: PipelineDealRow): Deal {
  return {
    id: row.id,
    stage: row.stage as StageId,
    clientName: row.buyer_name as string,
    property: [row.unit_no, row.project].filter(Boolean).join(" · "),
    developer: row.developer ?? "",
    unitPrice: row.unit_price ? Number(row.unit_price) / CENTAVOS_PER_PESO : undefined,
    lastStageChange: row.last_stage_change ?? row.updated_at ?? new Date().toISOString(),
    contactId: row.contact_id ?? undefined,
  };
}
