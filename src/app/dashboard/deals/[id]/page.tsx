import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { createClient } from "@/lib/supabase/server";
import DealDetailView from "./DealDetailView";
import type { DealDetail, ActivityEntry } from "@/types/deal-detail";
import { getUserPlanId, isFree } from "@/lib/subscription";

interface Props {
  params: Promise<{ id: string }>;
}

async function getDeal(id: string): Promise<{ deal: DealDetail; activity: ActivityEntry[] } | null> {
  let userId: string | null = null;

  if (process.env.NODE_ENV === "development" && process.env.DEV_USER_ID) {
    userId = process.env.DEV_USER_ID;
  } else {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    userId = user?.id ?? null;
  }

  if (!userId) return null;

  const admin = await createAdminClient();
  const [dealRes, activityRes] = await Promise.all([
    admin.from("deals").select("*").eq("id", id).eq("user_id", userId).single(),
    admin.from("deal_activity").select("*").eq("deal_id", id).order("created_at", { ascending: false }),
  ]);

  if (dealRes.error || !dealRes.data) return null;

  const row = dealRes.data;
  const deal: DealDetail = {
    id: row.id,
    stage: row.stage,
    lastStageChange: row.last_stage_change ?? row.updated_at,
    contact: {
      name: row.buyer_name,
      phone: row.buyer_phone ?? "",
      altPhone: row.buyer_alt_phone ?? undefined,
      email: row.buyer_email ?? undefined,
      address: row.buyer_address ?? undefined,
      occupation: row.buyer_occupation ?? undefined,
    },
    developer:       row.developer    ?? "",
    project:         row.project      ?? "",
    propertyType:    row.property_type ?? "condo",
    unitType:        row.unit_type    ?? "",
    floorLevel:      row.floor_level  ?? "",
    unitNo:          row.unit_no      ?? "",
    unitPrice:       row.unit_price   ? row.unit_price / 100 : 0,
    financingType:   row.financing_type ?? "bank_loan",
    reservationFee:  row.reservation_fee ? row.reservation_fee / 100 : undefined,
    checkedDocs:     row.checked_docs ?? [],
    notes:           row.notes ?? undefined,
    activity:        [],
    createdAt:       row.created_at,
    updatedAt:       row.updated_at,
    // Condo
    towerName:       row.tower_name ?? undefined,
    parkingIncluded: row.parking_included ?? false,
    // Shared area
    lotAreaSqm:      row.lot_area_sqm ?? undefined,
    floorAreaSqm:    row.floor_area_sqm ?? undefined,
    // House & Lot
    bedrooms:        row.bedrooms ?? undefined,
    bathrooms:       row.bathrooms ?? undefined,
    storeys:         row.storeys ?? undefined,
    // Lot Only
    pricePerSqm:     row.price_per_sqm ? row.price_per_sqm / 100 : undefined,
    lotClassification: row.lot_classification ?? undefined,
    cornerLot:       row.corner_lot ?? false,
    tctCct:          row.tct_cct ?? undefined,
    blockNo:         row.block_no ?? undefined,
  };

  const activity: ActivityEntry[] = (activityRes.data ?? []).map((a) => ({
    id: a.id,
    type: a.type,
    text: a.text,
    at: a.created_at,
    by: a.by_name ?? "You",
  }));

  return { deal, activity };
}

export default async function DealDetailPage({ params }: Props) {
  const { id } = await params;
  const [result, planId] = await Promise.all([getDeal(id), getUserPlanId()]);
  if (!result) notFound();
  return (
    <DealDetailView
      deal={result.deal}
      initialActivity={result.activity}
      isFree={isFree(planId)}
    />
  );
}
