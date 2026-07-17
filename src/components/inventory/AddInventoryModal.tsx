"use client";

import { useState } from "react";
import Sheet from "@/components/ui/Sheet";
import { TextField, SelectField } from "@/components/ui/Field";

const PROPERTY_TYPE_OPTIONS = [
  { value: "condo",     label: "Condo"       },
  { value: "house_lot", label: "House & Lot" },
  { value: "lot_only",  label: "Lot Only"    },
  { value: "commercial", label: "Commercial" },
];

export interface LotCategory {
  id: string;
  label: string;
  property_type: string;
  unit_type: string | null;
  lot_area_sqm: number | null;
  price_per_sqm: number | null;
  base_price: number | null;
  total_count: number;
  available: number;
  reserved: number;
  sold: number;
}

interface Props {
  projectId: string;
  onClose: () => void;
  onAdded: (category: LotCategory) => void;
}

export default function AddInventoryModal({ projectId, onClose, onAdded }: Props) {
  const [label, setLabel] = useState("");
  const [propertyType, setPropertyType] = useState("condo");
  const [unitType, setUnitType] = useState("");
  const [lotAreaSqm, setLotAreaSqm] = useState("");
  const [pricePerSqm, setPricePerSqm] = useState("");
  const [basePrice, setBasePrice] = useState("");
  const [totalCount, setTotalCount] = useState("1");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!label.trim()) { setError("Label is required"); return; }
    const count = parseInt(totalCount, 10);
    if (!Number.isFinite(count) || count < 0) { setError("Total count must be a non-negative integer"); return; }

    const payload: Record<string, unknown> = {
      label: label.trim(),
      property_type: propertyType,
      total_count: count,
    };
    if (unitType.trim()) payload.unit_type = unitType.trim();
    if (lotAreaSqm) payload.lot_area_sqm = parseFloat(lotAreaSqm);
    if (pricePerSqm) payload.price_per_sqm = Math.round(parseFloat(pricePerSqm.replace(/,/g, "")) * 100);
    if (basePrice) payload.base_price = Math.round(parseFloat(basePrice.replace(/,/g, "")) * 100);

    setLoading(true);
    setError("");
    const res = await fetch(`/api/projects/${projectId}/lot-categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Couldn't add lot category");
      setLoading(false);
      return;
    }
    const category = await res.json();
    onAdded({ ...category, available: category.total_count, reserved: 0, sold: 0 });
  }

  return (
    <Sheet open onClose={onClose} title="Add Lot Type">
      <form onSubmit={handleSubmit} className="space-y-4 p-4">
        <TextField label="Label" value={label} onChange={setLabel} placeholder="e.g. 1BR Corner Unit" />
        <SelectField label="Property Type" value={propertyType} onChange={setPropertyType} options={PROPERTY_TYPE_OPTIONS} />
        <TextField label="Unit Type" value={unitType} onChange={setUnitType} placeholder="e.g. Studio, 2BR" />
        <TextField
          label="Total Count"
          value={totalCount}
          onChange={(v) => setTotalCount(v.replace(/\D/g, ""))}
          inputMode="numeric"
        />
        <TextField
          label="Lot / Unit Area (sqm)"
          value={lotAreaSqm}
          onChange={(v) => setLotAreaSqm(v.replace(/[^0-9.]/g, ""))}
          inputMode="decimal"
        />
        <TextField
          label="Price per sqm"
          value={pricePerSqm}
          onChange={(v) => setPricePerSqm(v.replace(/[^0-9.,]/g, ""))}
          inputMode="decimal"
          prefix="₱"
        />
        <TextField
          label="Base Price"
          value={basePrice}
          onChange={(v) => setBasePrice(v.replace(/[^0-9.,]/g, ""))}
          inputMode="decimal"
          prefix="₱"
        />
        {error && <p className="text-sm" style={{ color: "var(--ds-danger-text)" }}>{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full text-white rounded-xl py-3 text-sm font-semibold disabled:opacity-50"
          style={{ background: "var(--ds-brand)" }}
        >
          {loading ? "Adding…" : "Add Lot Type"}
        </button>
      </form>
    </Sheet>
  );
}
