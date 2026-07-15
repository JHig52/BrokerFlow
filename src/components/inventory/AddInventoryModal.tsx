"use client";

import { useEffect, useRef, useState } from "react";
import type { InventoryItem, InventoryStatus, InventoryPropertyType, InventoryUnitType } from "@/types/inventory";
import { formatWithCommas } from "@/lib/format";
import Sheet from "@/components/ui/Sheet";
import { TextField, SelectField, TextareaField } from "@/components/ui/Field";
import { Switch } from "@/components/ui/Switch";

// ─── Constants ───────────────────────────────────────────────────────────────

const UNIT_TYPES: InventoryUnitType[] = [
  "Studio", "1BR", "2BR", "3BR", "Penthouse", "Commercial", "Parking",
];

const PROPERTY_TYPE_OPTIONS: { value: InventoryPropertyType; label: string }[] = [
  { value: "condo",               label: "Condo"         },
  { value: "lot",                 label: "Lot"           },
  { value: "house_lot",           label: "House & Lot"   },
  { value: "commercial_lot",      label: "Commercial Lot"},
  { value: "commercial_building", label: "Commercial Bldg"},
];

const LEASE_TYPES: InventoryPropertyType[] = ["lot", "commercial_lot", "commercial_building"];

function statusOptionsFor(pt: InventoryPropertyType): InventoryStatus[] {
  return LEASE_TYPES.includes(pt)
    ? ["available", "reserved", "sold", "for_lease"]
    : ["available", "reserved", "sold"];
}

const STATUS_COLORS: Record<InventoryStatus, string> = {
  available: "var(--ds-success)",
  reserved:  "var(--ds-warning)",
  sold:      "var(--ds-text-subtle)",
  for_lease: "var(--ds-brand)",
};

// ─── Types ────────────────────────────────────────────────────────────────────

interface Props {
  onAdded: (item: InventoryItem) => void;
  onClose: () => void;
  editItem?: InventoryItem;
}

interface PhotoEntry {
  url: string;
  preview: string;
  isNew: boolean;
  file?: File;
  uploading?: boolean;
  error?: string;
}

// ─── AnimatedSection ──────────────────────────────────────────────────────────
// Uses grid-template-rows trick: 0fr ↔ 1fr animates height without animating
// height directly (which causes layout thrash). Opacity fades simultaneously.

function AnimatedSection({ show, children }: { show: boolean; children: React.ReactNode }) {
  return (
    <div
      aria-hidden={!show}
      style={{
        display: "grid",
        gridTemplateRows: show ? "1fr" : "0fr",
        opacity: show ? 1 : 0,
        transition: "grid-template-rows 150ms cubic-bezier(0.23,1,0.32,1), opacity 150ms cubic-bezier(0.23,1,0.32,1)",
      }}
    >
      <div style={{ overflow: "hidden" }}>
        {children}
      </div>
    </div>
  );
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function AddInventoryModal({ onAdded, onClose, editItem }: Props) {
  const isEdit = !!editItem;
  const firstInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef  = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState("");

  const [propertyType, setPropertyType] = useState<InventoryPropertyType>(
    editItem?.property_type ?? "condo"
  );

  const [form, setForm] = useState({
    // ── always-present ──
    developer:    editItem?.developer    ?? "",
    project_name: editItem?.project_name ?? "",
    price:        editItem?.price != null ? String(editItem.price / 100) : "",
    status:       (editItem?.status ?? "available") as InventoryStatus,
    notes:        editItem?.notes ?? "",
    // ── condo ──
    unit_type:        (editItem?.unit_type   ?? "") as InventoryUnitType | "",
    floor_level:      editItem?.floor_level  ?? "",
    tower:            editItem?.tower        ?? "",
    unit_area_sqm:    editItem?.unit_area_sqm != null ? String(editItem.unit_area_sqm) : "",
    price_per_sqm:    editItem?.price_per_sqm != null ? String(editItem.price_per_sqm) : "",
    turnover_quarter: (editItem?.turnover_quarter ?? "") as "" | "Q1" | "Q2" | "Q3" | "Q4",
    turnover_year:    editItem?.turnover_year != null ? String(editItem.turnover_year) : "",
    parking_slots:    (editItem?.parking_slots ?? "") as "" | "none" | "1" | "2",
    view:             (editItem?.view ?? "") as "" | "City" | "Amenity" | "Garden" | "Bay",
    balcony:          editItem?.balcony ?? false,
    // ── lot / house_lot / commercial_lot ──
    lot_area_sqm:   editItem?.lot_area_sqm   != null ? String(editItem.lot_area_sqm)   : "",
    road_frontage:  editItem?.road_frontage  != null ? String(editItem.road_frontage)  : "",
    corner_lot:     editItem?.corner_lot     ?? false,
    // ── house_lot ──
    floor_area_sqm: editItem?.floor_area_sqm != null ? String(editItem.floor_area_sqm) : "",
    bedrooms:       editItem?.bedrooms       != null ? String(editItem.bedrooms)        : "",
    bathrooms:      editItem?.bathrooms      != null ? String(editItem.bathrooms)       : "",
    storeys:        (editItem?.storeys ?? "") as "" | "1" | "2" | "3+",
    // ── commercial_building ──
    total_floor_area: editItem?.total_floor_area != null ? String(editItem.total_floor_area) : "",
    num_floors:       editItem?.num_floors       != null ? String(editItem.num_floors)        : "",
    usage:            (editItem?.usage ?? "") as "" | "Office" | "Retail" | "Mixed-use" | "Warehouse",
  });

  const [photos, setPhotos] = useState<PhotoEntry[]>(() =>
    (editItem?.photo_urls ?? []).map((url) => ({ url, preview: url, isNew: false }))
  );

  // ── Auto-compute list price from price_per_sqm × area ────────────────────
  useEffect(() => {
    const ppsm = parseFloat(form.price_per_sqm.replace(/,/g, ""));
    const areaStr =
      propertyType === "condo"           ? form.unit_area_sqm :
      propertyType === "lot"             ? form.lot_area_sqm  :
      propertyType === "commercial_lot"  ? form.lot_area_sqm  : "";
    const area = parseFloat(areaStr);
    if (!isNaN(ppsm) && !isNaN(area) && ppsm > 0 && area > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setForm((f) => ({ ...f, price: formatWithCommas((ppsm * area).toFixed(0)) }));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.price_per_sqm, form.unit_area_sqm, form.lot_area_sqm, propertyType]);

  // ── Reset for_lease status when switching to a type that doesn't support it
  useEffect(() => {
    if (!LEASE_TYPES.includes(propertyType) && form.status === "for_lease") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setForm((f) => ({ ...f, status: "available" }));
    }
  }, [propertyType, form.status]);

  // Sheet owns body-scroll-lock, Esc-to-close, and initial focus-into-panel;
  // re-focus the Developer input specifically after Sheet's own effect
  // commits, to keep the exact pre-existing autofocus target.
  useEffect(() => {
    firstInputRef.current?.focus();
  }, []);

  useEffect(() => {
    return () => {
      photos.forEach((p) => { if (p.isNew && p.preview) URL.revokeObjectURL(p.preview); });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Helpers ───────────────────────────────────────────────────────────────
  function set(field: keyof typeof form, value: string | boolean) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    const toAdd = files.slice(0, 10 - photos.length);
    setPhotos((prev) => [
      ...prev,
      ...toAdd.map((file) => ({ url: "", preview: URL.createObjectURL(file), isNew: true, file })),
    ]);
    e.target.value = "";
  }

  function removePhoto(idx: number) {
    setPhotos((prev) => {
      const entry = prev[idx];
      if (entry.isNew && entry.preview) URL.revokeObjectURL(entry.preview);
      return prev.filter((_, i) => i !== idx);
    });
  }

  async function uploadPendingPhotos(): Promise<string[]> {
    const results = await Promise.all(
      photos.map(async (p, idx) => {
        if (!p.isNew || !p.file) return p.url;
        setPhotos((prev) => prev.map((e, i) => i === idx ? { ...e, uploading: true, error: undefined } : e));
        try {
          const fd = new FormData();
          fd.append("file", p.file);
          const res = await fetch("/api/inventory/upload", { method: "POST", body: fd });
          if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            throw new Error(body.error ?? "Upload failed");
          }
          const { url } = await res.json() as { url: string };
          setPhotos((prev) => prev.map((e, i) => i === idx ? { ...e, url, isNew: false, uploading: false } : e));
          return url;
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Upload failed";
          setPhotos((prev) => prev.map((e, i) => i === idx ? { ...e, uploading: false, error: msg } : e));
          throw err;
        }
      })
    );
    return results.filter((u): u is string => Boolean(u));
  }

  // ── Submit ────────────────────────────────────────────────────────────────
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return; // Enter-key resubmission while a request is already in flight
    setError("");
    if (!form.developer.trim())    { setError("Developer is required."); return; }
    if (!form.project_name.trim()) { setError("Project name is required."); return; }

    setSaving(true);
    try {
      let photoUrls: string[];
      try {
        photoUrls = await uploadPendingPhotos();
      } catch {
        setError("One or more photos failed to upload. Please remove them and try again.");
        setSaving(false);
        return;
      }

      // Start with fields present for every property type
      const payload: Record<string, unknown> = {
        property_type: propertyType,
        developer:     form.developer.trim(),
        project_name:  form.project_name.trim(),
        status:        form.status,
        notes:         form.notes.trim() || null,
        photo_urls:    photoUrls.length > 0 ? photoUrls : null,
        // Null out all type-specific fields so editing clears stale data
        unit_type: null, floor_level: null, tower: null, unit_area_sqm: null,
        price_per_sqm: null, turnover_quarter: null, turnover_year: null,
        parking_slots: null, view: null, balcony: false,
        lot_area_sqm: null, floor_area_sqm: null, bedrooms: null, bathrooms: null,
        storeys: null, road_frontage: null, corner_lot: false,
        total_floor_area: null, num_floors: null, usage: null,
      };

      if (form.price) {
        payload.price = parseFloat(form.price.replace(/,/g, ""));
      }

      if (propertyType === "condo") {
        if (form.unit_type)            payload.unit_type         = form.unit_type;
        if (form.floor_level.trim())   payload.floor_level       = form.floor_level.trim();
        if (form.tower.trim())         payload.tower             = form.tower.trim();
        if (form.unit_area_sqm)        payload.unit_area_sqm     = parseFloat(form.unit_area_sqm);
        if (form.price_per_sqm)        payload.price_per_sqm     = parseFloat(form.price_per_sqm.replace(/,/g, ""));
        if (form.turnover_quarter)     payload.turnover_quarter  = form.turnover_quarter;
        if (form.turnover_year)        payload.turnover_year     = parseInt(form.turnover_year);
        if (form.parking_slots)        payload.parking_slots     = form.parking_slots;
        if (form.view)                 payload.view              = form.view;
        payload.balcony = form.balcony;
      } else if (propertyType === "lot") {
        if (form.lot_area_sqm)         payload.lot_area_sqm      = parseFloat(form.lot_area_sqm);
        if (form.price_per_sqm)        payload.price_per_sqm     = parseFloat(form.price_per_sqm.replace(/,/g, ""));
      } else if (propertyType === "house_lot") {
        if (form.lot_area_sqm)         payload.lot_area_sqm      = parseFloat(form.lot_area_sqm);
        if (form.floor_area_sqm)       payload.floor_area_sqm    = parseFloat(form.floor_area_sqm);
        if (form.bedrooms)             payload.bedrooms          = parseInt(form.bedrooms);
        if (form.bathrooms)            payload.bathrooms         = parseInt(form.bathrooms);
        if (form.storeys)              payload.storeys           = form.storeys;
        if (form.status === "available" || form.status === "reserved") {
          if (form.turnover_quarter)   payload.turnover_quarter  = form.turnover_quarter;
          if (form.turnover_year)      payload.turnover_year     = parseInt(form.turnover_year);
        }
      } else if (propertyType === "commercial_lot") {
        if (form.lot_area_sqm)         payload.lot_area_sqm      = parseFloat(form.lot_area_sqm);
        if (form.price_per_sqm)        payload.price_per_sqm     = parseFloat(form.price_per_sqm.replace(/,/g, ""));
        if (form.road_frontage)        payload.road_frontage     = parseFloat(form.road_frontage);
        payload.corner_lot = form.corner_lot;
      } else if (propertyType === "commercial_building") {
        if (form.total_floor_area)     payload.total_floor_area  = parseFloat(form.total_floor_area);
        if (form.num_floors)           payload.num_floors        = parseInt(form.num_floors);
        if (form.usage)                payload.usage             = form.usage;
      }

      const url    = isEdit ? `/api/inventory/${editItem!.id}` : "/api/inventory";
      const method = isEdit ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? (isEdit ? "Failed to update unit" : "Failed to add unit"));
      }
      const item = await res.json() as InventoryItem;
      onAdded(item);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  const isAutoPrice = (propertyType === "condo" && !!form.unit_area_sqm && !!form.price_per_sqm)
    || (propertyType === "lot" && !!form.lot_area_sqm && !!form.price_per_sqm)
    || (propertyType === "commercial_lot" && !!form.lot_area_sqm && !!form.price_per_sqm);

  // House & Lot: show turnover only if status implies pre-selling
  const showHLTurnover = propertyType === "house_lot"
    && (form.status === "available" || form.status === "reserved");

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <Sheet open onClose={onClose} title={isEdit ? "Edit Unit" : "Add Inventory Unit"}>
        <form onSubmit={handleSubmit} className="px-5 py-4">

          {/* ── 1. Property Type selector ─────────────────────────────────── */}
          <div className="mb-4">
            <label className="block mb-1.5" style={{ font: "var(--text-label)", color: "var(--ds-text-heading)" }}>Property Type</label>
            <div className="flex gap-1.5 flex-wrap">
              {PROPERTY_TYPE_OPTIONS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPropertyType(value)}
                  className="text-xs font-medium px-3 py-1.5 rounded-full border transition-[background-color,color,border-color] duration-150 active:scale-[0.96]"
                  style={
                    propertyType === value
                      ? { background: "var(--ds-brand)", borderColor: "var(--ds-brand)", color: "#fff" }
                      : { background: "var(--ds-bg)", borderColor: "var(--ds-border)", color: "var(--ds-text-body)" }
                  }
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* ── 2. Developer (always visible) ────────────────────────────── */}
          <div className="mb-4">
            <TextField
              ref={firstInputRef}
              label="Developer *"
              value={form.developer}
              onChange={(v) => set("developer", v)}
              placeholder="e.g. Developer name"
            />
          </div>

          {/* ── 3. Project / Building (always visible) ───────────────────── */}
          <div className="mb-4">
            <TextField
              label="Project / Building *"
              value={form.project_name}
              onChange={(v) => set("project_name", v)}
              placeholder="e.g. Park Central Towers"
            />
          </div>

          {/* ── CONDO fields ─────────────────────────────────────────────── */}
          <AnimatedSection show={propertyType === "condo"}>
            <div className="mb-4">
              <div className="grid grid-cols-2 gap-3">
                <SelectField
                  label="Unit Type"
                  value={form.unit_type}
                  onChange={(v) => set("unit_type", v)}
                  options={[{ value: "", label: "Any" }, ...UNIT_TYPES.map((t) => ({ value: t, label: t }))]}
                />
                <TextField label="Floor Level" value={form.floor_level} onChange={(v) => set("floor_level", v)} placeholder="e.g. 12F" />
              </div>
            </div>

            <div className="mb-4">
              <TextField label="Tower" value={form.tower} onChange={(v) => set("tower", v)} placeholder="e.g. Tower A" />
            </div>

            <div className="mb-4">
              <div className="grid grid-cols-2 gap-3">
                <TextField label="Unit Area (sqm)" type="number" inputMode="decimal" min={0} value={form.unit_area_sqm} onChange={(v) => set("unit_area_sqm", v)} placeholder="e.g. 32" />
                <TextField label="Price / sqm (₱)" inputMode="numeric" prefix="₱" value={form.price_per_sqm} onChange={(v) => set("price_per_sqm", formatWithCommas(v))} placeholder="0" />
              </div>
            </div>

            <div className="mb-4">
              <label className="block mb-1.5" style={{ font: "var(--text-label)", color: "var(--ds-text-heading)" }}>Turnover</label>
              <div className="flex gap-2">
                <div className="flex gap-1">
                  {(["Q1", "Q2", "Q3", "Q4"] as const).map((q) => (
                    <button key={q} type="button" onClick={() => set("turnover_quarter", form.turnover_quarter === q ? "" : q)}
                      className="text-xs font-medium px-2.5 py-2 rounded-lg border transition-colors duration-100"
                      style={form.turnover_quarter === q ? { background: "var(--ds-brand)", borderColor: "var(--ds-brand)", color: "#fff" } : { background: "var(--ds-bg)", borderColor: "var(--ds-border)", color: "var(--ds-text-body)" }}>
                      {q}
                    </button>
                  ))}
                </div>
                <div className="flex-1 min-w-0">
                  <TextField label="" type="number" inputMode="numeric" value={form.turnover_year} onChange={(v) => set("turnover_year", v)} placeholder="Year" min={2024} max={2040} />
                </div>
              </div>
            </div>

            <div className="mb-4">
              <div className="grid grid-cols-2 gap-3">
                <SelectField
                  label="Parking Slots"
                  value={form.parking_slots}
                  onChange={(v) => set("parking_slots", v)}
                  options={[{ value: "", label: "—" }, { value: "none", label: "None" }, { value: "1", label: "1 slot" }, { value: "2", label: "2 slots" }]}
                />
                <SelectField
                  label="View"
                  value={form.view}
                  onChange={(v) => set("view", v)}
                  options={[{ value: "", label: "—" }, { value: "City", label: "City" }, { value: "Amenity", label: "Amenity" }, { value: "Garden", label: "Garden" }, { value: "Bay", label: "Bay" }]}
                />
              </div>
            </div>

            <div className="mb-4">
              <Switch on={form.balcony} onToggle={() => set("balcony", !form.balcony)} label="Balcony included" />
            </div>
          </AnimatedSection>

          {/* ── LOT fields ───────────────────────────────────────────────── */}
          <AnimatedSection show={propertyType === "lot"}>
            <div className="mb-4">
              <div className="grid grid-cols-2 gap-3">
                <TextField label="Lot Area (sqm)" type="number" inputMode="decimal" min={0} value={form.lot_area_sqm} onChange={(v) => set("lot_area_sqm", v)} placeholder="e.g. 200" />
                <TextField label="Price / sqm (₱)" inputMode="numeric" prefix="₱" value={form.price_per_sqm} onChange={(v) => set("price_per_sqm", formatWithCommas(v))} placeholder="0" />
              </div>
            </div>
          </AnimatedSection>

          {/* ── HOUSE & LOT fields ───────────────────────────────────────── */}
          <AnimatedSection show={propertyType === "house_lot"}>
            <div className="mb-4">
              <div className="grid grid-cols-2 gap-3">
                <TextField label="Lot Area (sqm)" type="number" inputMode="decimal" min={0} value={form.lot_area_sqm} onChange={(v) => set("lot_area_sqm", v)} placeholder="e.g. 120" />
                <TextField label="Floor Area (sqm)" type="number" inputMode="decimal" min={0} value={form.floor_area_sqm} onChange={(v) => set("floor_area_sqm", v)} placeholder="e.g. 80" />
              </div>
            </div>

            <div className="mb-4">
              <div className="grid grid-cols-2 gap-3">
                <SelectField
                  label="Bedrooms"
                  value={form.bedrooms}
                  onChange={(v) => set("bedrooms", v)}
                  options={[{ value: "", label: "—" }, ...["1","2","3","4","5","6"].map((n) => ({ value: n, label: n }))]}
                />
                <SelectField
                  label="Bathrooms"
                  value={form.bathrooms}
                  onChange={(v) => set("bathrooms", v)}
                  options={[{ value: "", label: "—" }, ...["1","2","3","4","5"].map((n) => ({ value: n, label: n }))]}
                />
              </div>
            </div>

            <div className="mb-4">
              <label className="block mb-1.5" style={{ font: "var(--text-label)", color: "var(--ds-text-heading)" }}>Storeys</label>
              <div className="flex gap-2">
                {(["1", "2", "3+"] as const).map((s) => (
                  <button key={s} type="button" onClick={() => set("storeys", form.storeys === s ? "" : s)}
                    className="text-xs font-medium px-4 py-2 rounded-lg border transition-colors duration-100"
                    style={form.storeys === s ? { background: "var(--ds-brand)", borderColor: "var(--ds-brand)", color: "#fff" } : { background: "var(--ds-bg)", borderColor: "var(--ds-border)", color: "var(--ds-text-body)" }}>
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <AnimatedSection show={showHLTurnover}>
              <div className="mb-4">
                <label className="block mb-1.5" style={{ font: "var(--text-label)", color: "var(--ds-text-heading)" }}>Turnover</label>
                <div className="flex gap-2">
                  <div className="flex gap-1">
                    {(["Q1","Q2","Q3","Q4"] as const).map((q) => (
                      <button key={q} type="button" onClick={() => set("turnover_quarter", form.turnover_quarter === q ? "" : q)}
                        className="text-xs font-medium px-2.5 py-2 rounded-lg border transition-colors duration-100"
                        style={form.turnover_quarter === q ? { background: "var(--ds-brand)", borderColor: "var(--ds-brand)", color: "#fff" } : { background: "var(--ds-bg)", borderColor: "var(--ds-border)", color: "var(--ds-text-body)" }}>
                        {q}
                      </button>
                    ))}
                  </div>
                  <div className="flex-1 min-w-0">
                    <TextField label="" type="number" inputMode="numeric" value={form.turnover_year} onChange={(v) => set("turnover_year", v)} placeholder="Year" min={2024} max={2040} />
                  </div>
                </div>
              </div>
            </AnimatedSection>
          </AnimatedSection>

          {/* ── COMMERCIAL LOT fields ────────────────────────────────────── */}
          <AnimatedSection show={propertyType === "commercial_lot"}>
            <div className="mb-4">
              <div className="grid grid-cols-2 gap-3">
                <TextField label="Lot Area (sqm)" type="number" inputMode="decimal" min={0} value={form.lot_area_sqm} onChange={(v) => set("lot_area_sqm", v)} placeholder="e.g. 500" />
                <TextField label="Price / sqm (₱)" inputMode="numeric" prefix="₱" value={form.price_per_sqm} onChange={(v) => set("price_per_sqm", formatWithCommas(v))} placeholder="0" />
              </div>
            </div>

            <div className="mb-4">
              <TextField label="Road Frontage (meters, optional)" type="number" inputMode="decimal" min={0} value={form.road_frontage} onChange={(v) => set("road_frontage", v)} placeholder="e.g. 12" />
            </div>

            <div className="mb-4">
              <Switch on={form.corner_lot} onToggle={() => set("corner_lot", !form.corner_lot)} label="Corner lot" />
            </div>
          </AnimatedSection>

          {/* ── COMMERCIAL BUILDING fields ───────────────────────────────── */}
          <AnimatedSection show={propertyType === "commercial_building"}>
            <div className="mb-4">
              <div className="grid grid-cols-2 gap-3">
                <TextField label="Total Floor Area (sqm)" type="number" inputMode="decimal" min={0} value={form.total_floor_area} onChange={(v) => set("total_floor_area", v)} placeholder="e.g. 2000" />
                <TextField label="Number of Floors" type="number" inputMode="numeric" min={1} value={form.num_floors} onChange={(v) => set("num_floors", v)} placeholder="e.g. 5" />
              </div>
            </div>

            <div className="mb-4">
              <SelectField
                label="Usage"
                value={form.usage}
                onChange={(v) => set("usage", v)}
                options={[{ value: "", label: "—" }, { value: "Office", label: "Office" }, { value: "Retail", label: "Retail" }, { value: "Mixed-use", label: "Mixed-use" }, { value: "Warehouse", label: "Warehouse" }]}
              />
            </div>
          </AnimatedSection>

          {/* ── List Price (always visible, auto-computed for some types) ── */}
          <div className="mb-4">
            <div className="flex items-baseline gap-1.5 mb-1.5">
              <label className="block" style={{ font: "var(--text-label)", color: "var(--ds-text-heading)" }}>List Price (₱)</label>
              {isAutoPrice && <span className="text-xs font-normal" style={{ color: "var(--ds-brand)" }}>auto-computed</span>}
            </div>
            <TextField
              label=""
              inputMode="numeric"
              prefix="₱"
              value={form.price}
              onChange={(v) => set("price", formatWithCommas(v))}
              readOnly={isAutoPrice}
              disabled={isAutoPrice}
              placeholder="0"
            />
          </div>

          {/* ── Status (always visible, options vary by type) ─────────────── */}
          <div className="mb-4">
            <label className="block mb-1.5" style={{ font: "var(--text-label)", color: "var(--ds-text-heading)" }}>Status</label>
            <div className={`grid gap-2 ${statusOptionsFor(propertyType).length === 4 ? "grid-cols-4" : "grid-cols-3"}`}>
              {statusOptionsFor(propertyType).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => set("status", s)}
                  className="py-2.5 rounded-xl text-xs font-medium capitalize border transition-[background-color,color,border-color] duration-150"
                  style={form.status === s
                    ? { background: STATUS_COLORS[s], borderColor: STATUS_COLORS[s], color: "#fff" }
                    : { background: "var(--ds-bg)", borderColor: "var(--ds-border)", color: "var(--ds-text-subtle)" }}
                >
                  {s === "for_lease" ? "For Lease" : s}
                </button>
              ))}
            </div>
          </div>

          {/* ── Photos (DO NOT TOUCH) ─────────────────────────────────────── */}
          <div className="mb-4">
            <label className="block mb-1.5" style={{ font: "var(--text-label)", color: "var(--ds-text-heading)" }}>Photos ({photos.length}/10)</label>
            {photos.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2">
                {photos.map((p, idx) => (
                  <div key={idx} className="relative w-20 h-20 rounded-xl overflow-hidden bg-gray-100 border border-gray-200 shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.preview} alt={`Photo ${idx + 1}`} className="w-full h-full object-cover" />
                    {p.uploading && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                        <svg className="w-5 h-5 text-white animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z"/>
                        </svg>
                      </div>
                    )}
                    {p.error && (
                      <div className="absolute inset-0 bg-red-500/70 flex items-center justify-center p-1">
                        <span className="text-white text-[9px] text-center leading-tight">Upload failed</span>
                      </div>
                    )}
                    <button type="button" onClick={() => removePhoto(idx)} disabled={p.uploading}
                      className="absolute top-1 right-1 w-5 h-5 bg-black/60 rounded-full flex items-center justify-center text-white hover:bg-black/80 disabled:opacity-50" aria-label="Remove photo">
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
            {photos.length < 10 && (
              <>
                <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/heic,.heic,.heif" multiple className="sr-only" onChange={handleFileChange} />
                <button type="button" onClick={() => fileInputRef.current?.click()}
                  className="w-full py-3 border-2 border-dashed border-gray-200 rounded-xl text-sm text-gray-400 hover:border-[var(--ds-brand-medium)] hover:text-[var(--ds-brand)] transition-colors flex items-center justify-center gap-2">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Add Photos
                </button>
              </>
            )}
          </div>

          {/* ── Notes (DO NOT TOUCH) ──────────────────────────────────────── */}
          <div className="mb-4">
            <TextareaField
              label="Notes"
              value={form.notes}
              onChange={(v) => set("notes", v)}
              rows={2}
              placeholder="Parking included, pet-friendly floor, corner unit…"
            />
          </div>

          {error && <p className="text-xs mb-3" style={{ color: "var(--ds-danger)" }}>{error}</p>}

          <div className="pb-4">
            <button type="submit" disabled={saving}
              className="w-full py-3.5 active:scale-[0.98] disabled:opacity-50 text-white font-semibold text-sm rounded-2xl transition-[transform,background-color] duration-150"
              style={{ background: "var(--ds-brand)" }}>
              {saving ? (isEdit ? "Saving…" : "Adding…") : (isEdit ? "Save Changes" : "Add to Inventory")}
            </button>
          </div>
        </form>
      </Sheet>
  );
}
