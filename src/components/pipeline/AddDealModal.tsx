"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { Deal, StageId, PropertyType } from "@/types/deals";

interface ContactSuggestion {
  id: string;
  full_name: string;
  phone?: string;
  email?: string;
  occupation?: string;
  deals?: { id: string; stage: string; developer?: string; project?: string }[];
}

interface Props {
  onClose: () => void;
  onDealAdded: (deal: Deal) => void;
}

const PROPERTY_TYPES: { value: PropertyType; label: string; icon: string }[] = [
  { value: "condo",      label: "Condo",       icon: "🏢" },
  { value: "house_lot",  label: "House & Lot",  icon: "🏠" },
  { value: "lot_only",   label: "Lot Only",     icon: "📐" },
  { value: "commercial", label: "Commercial",   icon: "🏪" },
];

const FINANCING_OPTIONS = [
  { value: "bank_loan", label: "Bank Loan" },
  { value: "in_house",  label: "In-House" },
  { value: "pagibig",   label: "Pag-IBIG" },
];

const COMMON_DEVELOPERS = [
  "SMDC", "Ayala Land", "DMCI Homes", "Megaworld", "Filinvest",
  "Robinsons Land", "Federal Land", "Vista Land", "8990 Housing",
];

const UNIT_TYPES = ["Studio", "1BR", "2BR", "3BR", "4BR"];
const LOT_CLASSIFICATIONS = [
  { value: "residential", label: "Residential" },
  { value: "commercial",  label: "Commercial" },
  { value: "industrial",  label: "Industrial" },
];

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-500 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
    </div>
  );
}

const INPUT = "w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent";

const STAGE_LABELS: Record<string, string> = {
  new_lead: "Lead", site_visit_scheduled: "Site Visit", site_visit_done: "Visit Done",
  reservation_fee_paid: "Reserved", cts_signed: "CTS", loan_financing: "Financing",
  rfo: "RFO", turned_over: "Closed",
};

function initials(name: string) {
  return name.split(" ").slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
}

export default function AddDealModal({ onClose, onDealAdded }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const firstInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const suggestionRef = useRef<HTMLDivElement>(null);

  // Contact search state
  const [linkedContact, setLinkedContact] = useState<ContactSuggestion | null>(null);
  const [suggestions, setSuggestions] = useState<ContactSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [dupWarning, setDupWarning] = useState<string | null>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [propertyType, setPropertyType] = useState<PropertyType>("condo");

  const [form, setForm] = useState({
    buyer_name:     "",
    buyer_phone:    "",
    developer:      "",
    project:        "",
    unit_no:        "",
    financing_type: "bank_loan",
    unit_price:     "",
    // Condo
    tower_name:     "",
    unit_type:      "",
    floor_level:    "",
    lot_area_sqm:   "",
    parking_included: false,
    // House & Lot
    floor_area_sqm: "",
    bedrooms:       "",
    bathrooms:      "",
    storeys:        "",
    // Lot Only
    price_per_sqm:  "",
    lot_classification: "residential",
    corner_lot:     false,
    tct_cct:        "",
    block_no:       "",
  });

  // Search contacts by name (debounced)
  const searchByName = useCallback(async (q: string) => {
    if (linkedContact || q.length < 2) { setSuggestions([]); setShowSuggestions(false); return; }
    try {
      const res = await fetch(`/api/contacts?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data: ContactSuggestion[] = await res.json();
        setSuggestions(data.slice(0, 5));
        setShowSuggestions(data.length > 0);
      }
    } catch { /* silent */ }
  }, [linkedContact]);

  // Check phone for duplicate contact
  const checkPhoneDup = useCallback(async (phone: string) => {
    if (linkedContact || phone.length < 10) { setDupWarning(null); return; }
    const normalized = phone.replace(/\D/g, "").replace(/^0/, "63").replace(/^(?!63)/, "63");
    try {
      const res = await fetch(`/api/contacts?q=${encodeURIComponent(normalized)}`);
      if (res.ok) {
        const data: ContactSuggestion[] = await res.json();
        const match = data.find((c) => c.phone?.replace(/\D/g, "").replace(/^0/, "63").replace(/^(?!63)/, "63") === normalized);
        if (match) {
          setDupWarning(`Possible duplicate — ${match.full_name} already has this number`);
          setSuggestions([match]);
          setShowSuggestions(true);
        } else {
          setDupWarning(null);
        }
      }
    } catch { /* silent */ }
  }, [linkedContact]);

  function handleNameChange(val: string) {
    set("buyer_name", val);
    setLinkedContact(null);
    setDupWarning(null);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => searchByName(val), 280);
  }

  function handlePhoneChange(val: string) {
    set("buyer_phone", val.replace(/\D/g, "").slice(0, 11));
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => checkPhoneDup(val), 500);
  }

  function selectContact(c: ContactSuggestion) {
    setLinkedContact(c);
    set("buyer_name", c.full_name);
    if (c.phone) set("buyer_phone", c.phone.replace(/^\+63/, "").replace(/^63/, ""));
    setSuggestions([]);
    setShowSuggestions(false);
    setDupWarning(null);
  }

  function unlinkContact() {
    setLinkedContact(null);
    setDupWarning(null);
    setSuggestions([]);
    setShowSuggestions(false);
    setTimeout(() => nameInputRef.current?.focus(), 50);
  }

  // Close suggestions on outside click
  useEffect(() => {
    if (!showSuggestions) return;
    function handler(e: MouseEvent) {
      if (suggestionRef.current && !suggestionRef.current.contains(e.target as Node) &&
          nameInputRef.current && !nameInputRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showSuggestions]);

  // Auto-compute unit price from lot area × price per sqm
  useEffect(() => {
    if (propertyType !== "lot_only") return;
    const area = parseFloat(form.lot_area_sqm);
    const ppsm = parseFloat(form.price_per_sqm.replace(/,/g, ""));
    if (!isNaN(area) && !isNaN(ppsm) && area > 0 && ppsm > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setForm((p) => ({ ...p, unit_price: (area * ppsm).toFixed(0) }));
    }
  }, [form.lot_area_sqm, form.price_per_sqm, propertyType]);

  useEffect(() => {
    firstInputRef.current?.focus();
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  function set(field: keyof typeof form, value: string | boolean) {
    setForm((p) => ({ ...p, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.buyer_name.trim()) { setError("Client name is required"); return; }
    setError("");
    setLoading(true);

    const payload: Record<string, unknown> = {
      property_type:  propertyType,
      buyer_name:     form.buyer_name.trim(),
      developer:      form.developer.trim()   || null,
      project:        form.project.trim()     || null,
      unit_no:        form.unit_no.trim()     || null,
      financing_type: form.financing_type,
      stage:          "new_lead",
    };

    if (linkedContact) payload.contact_id = linkedContact.id;

    if (form.buyer_phone.trim()) {
      const raw = form.buyer_phone.replace(/\D/g, "");
      // raw may already contain country code (63...) or start with 0 or 9
      if (raw.startsWith("63")) payload.buyer_phone = "+" + raw;
      else if (raw.startsWith("0")) payload.buyer_phone = "+63" + raw.slice(1);
      else payload.buyer_phone = "+63" + raw;
    }

    const priceRaw = parseFloat(form.unit_price.replace(/,/g, ""));
    if (!isNaN(priceRaw)) payload.unit_price = Math.round(priceRaw * 100);

    if (propertyType === "condo") {
      if (form.tower_name.trim())  payload.tower_name      = form.tower_name.trim();
      if (form.unit_type)          payload.unit_type        = form.unit_type;
      if (form.floor_level.trim()) payload.floor_level      = form.floor_level.trim();
      if (form.lot_area_sqm)       payload.lot_area_sqm     = parseFloat(form.lot_area_sqm);
      payload.parking_included = form.parking_included;
    }

    if (propertyType === "house_lot") {
      if (form.lot_area_sqm)   payload.lot_area_sqm   = parseFloat(form.lot_area_sqm);
      if (form.floor_area_sqm) payload.floor_area_sqm  = parseFloat(form.floor_area_sqm);
      if (form.bedrooms)       payload.bedrooms         = parseInt(form.bedrooms);
      if (form.bathrooms)      payload.bathrooms        = parseInt(form.bathrooms);
      if (form.storeys)        payload.storeys          = parseInt(form.storeys);
    }

    if (propertyType === "lot_only") {
      if (form.lot_area_sqm)       payload.lot_area_sqm      = parseFloat(form.lot_area_sqm);
      if (form.price_per_sqm)      payload.price_per_sqm     = Math.round(parseFloat(form.price_per_sqm.replace(/,/g, "")) * 100);
      payload.lot_classification   = form.lot_classification;
      payload.corner_lot           = form.corner_lot;
      if (form.tct_cct.trim())     payload.tct_cct           = form.tct_cct.trim();
      if (form.block_no.trim())    payload.block_no           = form.block_no.trim();
    }

    try {
      const res = await fetch("/api/deals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        if (res.status === 402 || json.error === "free_limit_reached") {
          throw new Error("You've reached the 5-deal free plan limit. Upgrade to add unlimited deals.");
        }
        throw new Error(json.error ?? "Failed to create deal");
      }
      const data = await res.json();
      const newDeal: Deal = {
        id:              data.id,
        stage:           (data.stage ?? "new_lead") as StageId,
        clientName:      data.buyer_name,
        property:        [data.unit_no, data.project].filter(Boolean).join(" · "),
        developer:       data.developer ?? "",
        lastStageChange: data.last_stage_change ?? data.updated_at ?? new Date().toISOString(),
        unitPrice:       data.unit_price ? data.unit_price / 100 : undefined,
        propertyType:    data.property_type ?? propertyType,
        updatedAt:       data.updated_at,
      };
      onDealAdded(newDeal);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-backdrop absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="modal-sheet sm:modal-dialog relative w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden flex flex-col sm:max-h-[90vh]">
        <div className="flex justify-center pt-3 pb-0 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-gray-200" />
        </div>
        <div className="px-5 pt-4 pb-2 flex items-center justify-between">
          <h2 className="text-base font-bold text-gray-900">New Deal</h2>
          <button onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit}
          className="px-5 space-y-3.5 overflow-y-auto max-h-[80vh] sm:max-h-[70vh]"
          style={{ paddingBottom: "max(24px, calc(env(safe-area-inset-bottom) + 16px))" }}>

          {/* Property Type */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Property Type</label>
            <div className="grid grid-cols-4 gap-1.5">
              {PROPERTY_TYPES.map((pt) => (
                <button key={pt.value} type="button" onClick={() => setPropertyType(pt.value)}
                  className={`flex flex-col items-center gap-1 py-2 rounded-xl text-xs font-medium border transition-colors ${
                    propertyType === pt.value
                      ? "bg-blue-600 border-blue-600 text-white"
                      : "border-gray-200 text-gray-600 hover:border-blue-300 bg-gray-50"
                  }`}>
                  <span className="text-base">{pt.icon}</span>
                  <span className="leading-none text-center" style={{ fontSize: "10px" }}>{pt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Client Name with contact type-ahead */}
          <Field label="Client Name" required>
            <div className="relative">
              {linkedContact ? (
                <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-blue-300 bg-blue-50">
                  <div className="w-6 h-6 rounded-full bg-blue-200 flex items-center justify-center shrink-0">
                    <span className="text-[9px] font-bold text-blue-700">{initials(linkedContact.full_name)}</span>
                  </div>
                  <span className="flex-1 text-sm font-semibold text-blue-800 truncate">{linkedContact.full_name}</span>
                  <span className="text-[10px] text-blue-500 shrink-0">linked</span>
                  <button type="button" onClick={unlinkContact}
                    className="ml-1 text-blue-400 hover:text-blue-600 transition-colors" aria-label="Unlink contact">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ) : (
                <input
                  ref={(el) => { (firstInputRef as React.MutableRefObject<HTMLInputElement | null>).current = el; (nameInputRef as React.MutableRefObject<HTMLInputElement | null>).current = el; }}
                  type="text" placeholder="e.g. Maria Santos"
                  value={form.buyer_name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
                  className={INPUT} required autoComplete="off" />
              )}

              {/* Suggestions dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <div ref={suggestionRef}
                  className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl border border-gray-200 shadow-lg z-50 overflow-hidden">
                  <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide px-3 pt-2.5 pb-1">Existing contacts</p>
                  {suggestions.map((c) => {
                    const latestDeal = c.deals?.[0];
                    return (
                      <button key={c.id} type="button"
                        onMouseDown={(e) => { e.preventDefault(); selectContact(c); }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-blue-50 transition-colors text-left">
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                          <span className="text-xs font-bold text-blue-600">{initials(c.full_name)}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate">{c.full_name}</p>
                          <p className="text-xs text-gray-400 truncate">{c.phone ?? c.email ?? "No contact info"}</p>
                        </div>
                        {latestDeal && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-600 shrink-0">
                            {STAGE_LABELS[latestDeal.stage] ?? latestDeal.stage}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Duplicate warning */}
            {dupWarning && !linkedContact && (
              <p className="mt-1.5 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 flex items-start gap-1.5">
                <svg className="w-3.5 h-3.5 shrink-0 mt-px" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                </svg>
                {dupWarning}
              </p>
            )}
          </Field>

          {/* Mobile */}
          <Field label="Mobile Number">
            <div className="flex">
              <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm select-none">🇵🇭 +63</span>
              <input type="tel" inputMode="numeric" placeholder="9XX XXX XXXX"
                value={form.buyer_phone}
                onChange={(e) => handlePhoneChange(e.target.value)}
                readOnly={!!linkedContact}
                className={`flex-1 rounded-r-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${linkedContact ? "bg-gray-50 text-gray-500" : ""}`} />
            </div>
          </Field>

          {/* Developer */}
          <Field label="Developer">
            <input type="text" list="dev-list" placeholder="e.g. SMDC, Ayala Land…"
              value={form.developer} onChange={(e) => set("developer", e.target.value)}
              className={INPUT} />
            <datalist id="dev-list">
              {COMMON_DEVELOPERS.map((d) => <option key={d} value={d} />)}
            </datalist>
          </Field>

          {/* Project / Unit */}
          <div className="grid grid-cols-2 gap-3">
            <Field label={propertyType === "lot_only" ? "Subdivision" : "Project / Building"}>
              <input type="text"
                placeholder={propertyType === "lot_only" ? "e.g. Vermosa" : "e.g. Shore Residences"}
                value={form.project} onChange={(e) => set("project", e.target.value)}
                className={INPUT} />
            </Field>
            <Field label={propertyType === "lot_only" ? "Block & Lot" : "Unit No."}>
              <input type="text"
                placeholder={propertyType === "lot_only" ? "Blk 3 Lot 5" : "e.g. 12B"}
                value={propertyType === "lot_only" ? form.block_no : form.unit_no}
                onChange={(e) => set(propertyType === "lot_only" ? "block_no" : "unit_no", e.target.value)}
                className={INPUT} />
            </Field>
          </div>

          {/* ── Condo-specific fields ── */}
          {propertyType === "condo" && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Tower Name">
                  <input type="text" placeholder="e.g. Tower A" value={form.tower_name}
                    onChange={(e) => set("tower_name", e.target.value)} className={INPUT} />
                </Field>
                <Field label="Floor Level">
                  <input type="text" placeholder="e.g. 12th Floor" value={form.floor_level}
                    onChange={(e) => set("floor_level", e.target.value)} className={INPUT} />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Unit Type">
                  <select value={form.unit_type} onChange={(e) => set("unit_type", e.target.value)}
                    className={INPUT}>
                    <option value="">Select…</option>
                    {UNIT_TYPES.map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                </Field>
                <Field label="Unit Area (sqm)">
                  <input type="number" inputMode="decimal" placeholder="e.g. 32" value={form.lot_area_sqm}
                    onChange={(e) => set("lot_area_sqm", e.target.value)} min={0} className={INPUT} />
                </Field>
              </div>
              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <div className={`relative w-9 h-5 rounded-full transition-colors ${form.parking_included ? "bg-blue-600" : "bg-gray-200"}`}
                  onClick={() => set("parking_included", !form.parking_included)}>
                  <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${form.parking_included ? "translate-x-4" : "translate-x-0.5"}`} />
                </div>
                <span className="text-sm text-gray-700">Parking slot included</span>
              </label>
            </>
          )}

          {/* ── House & Lot fields ── */}
          {propertyType === "house_lot" && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Lot Area (sqm)">
                  <input type="number" inputMode="decimal" placeholder="e.g. 120" value={form.lot_area_sqm}
                    onChange={(e) => set("lot_area_sqm", e.target.value)} min={0} className={INPUT} />
                </Field>
                <Field label="Floor Area (sqm)">
                  <input type="number" inputMode="decimal" placeholder="e.g. 80" value={form.floor_area_sqm}
                    onChange={(e) => set("floor_area_sqm", e.target.value)} min={0} className={INPUT} />
                </Field>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Bedrooms">
                  <input type="number" inputMode="numeric" placeholder="3" value={form.bedrooms}
                    onChange={(e) => set("bedrooms", e.target.value)} min={0} max={20} className={INPUT} />
                </Field>
                <Field label="Bathrooms">
                  <input type="number" inputMode="numeric" placeholder="2" value={form.bathrooms}
                    onChange={(e) => set("bathrooms", e.target.value)} min={0} max={20} className={INPUT} />
                </Field>
                <Field label="Storeys">
                  <input type="number" inputMode="numeric" placeholder="2" value={form.storeys}
                    onChange={(e) => set("storeys", e.target.value)} min={1} max={10} className={INPUT} />
                </Field>
              </div>
            </>
          )}

          {/* ── Lot Only fields ── */}
          {propertyType === "lot_only" && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Lot Area (sqm)">
                  <input type="number" inputMode="decimal" placeholder="e.g. 200" value={form.lot_area_sqm}
                    onChange={(e) => set("lot_area_sqm", e.target.value)} min={0} className={INPUT} />
                </Field>
                <Field label="Price / sqm (₱)">
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">₱</span>
                    <input type="text" inputMode="decimal" placeholder="0"
                      value={form.price_per_sqm}
                      onChange={(e) => set("price_per_sqm", e.target.value.replace(/[^0-9.,]/g, ""))}
                      className={`${INPUT} pl-7`} />
                  </div>
                </Field>
              </div>
              <Field label="Lot Classification">
                <div className="grid grid-cols-3 gap-2">
                  {LOT_CLASSIFICATIONS.map((lc) => (
                    <button key={lc.value} type="button" onClick={() => set("lot_classification", lc.value)}
                      className={`py-2 rounded-lg text-xs font-medium border transition-colors ${
                        form.lot_classification === lc.value
                          ? "bg-blue-600 border-blue-600 text-white"
                          : "border-gray-300 text-gray-600 hover:border-blue-400"
                      }`}>
                      {lc.label}
                    </button>
                  ))}
                </div>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="TCT / CCT No. (optional)">
                  <input type="text" placeholder="e.g. TCT-12345" value={form.tct_cct}
                    onChange={(e) => set("tct_cct", e.target.value)} className={INPUT} />
                </Field>
                <div className="flex items-end pb-0.5">
                  <label className="flex items-center gap-2.5 cursor-pointer select-none">
                    <div className={`relative w-9 h-5 rounded-full transition-colors ${form.corner_lot ? "bg-blue-600" : "bg-gray-200"}`}
                      onClick={() => set("corner_lot", !form.corner_lot)}>
                      <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${form.corner_lot ? "translate-x-4" : "translate-x-0.5"}`} />
                    </div>
                    <span className="text-sm text-gray-700">Corner lot</span>
                  </label>
                </div>
              </div>
            </>
          )}

          {/* Financing Type */}
          <Field label="Financing Type">
            <div className="grid grid-cols-3 gap-2">
              {FINANCING_OPTIONS.map((opt) => (
                <button key={opt.value} type="button" onClick={() => set("financing_type", opt.value)}
                  className={`py-2 rounded-lg text-xs font-medium border transition-colors ${
                    form.financing_type === opt.value
                      ? "bg-blue-600 border-blue-600 text-white"
                      : "border-gray-300 text-gray-600 hover:border-blue-400"
                  }`}>
                  {opt.label}
                </button>
              ))}
            </div>
          </Field>

          {/* Unit Price */}
          <Field label={propertyType === "lot_only" ? "Total Price (₱) — auto-computed" : "Unit Price (₱)"}>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">₱</span>
              <input type="text" inputMode="decimal" placeholder="0"
                value={form.unit_price}
                onChange={(e) => set("unit_price", e.target.value.replace(/[^0-9.,]/g, ""))}
                readOnly={propertyType === "lot_only" && !!form.lot_area_sqm && !!form.price_per_sqm}
                className={`${INPUT} pl-7 ${propertyType === "lot_only" && form.lot_area_sqm && form.price_per_sqm ? "bg-gray-50 text-gray-500" : ""}`} />
            </div>
          </Field>

          {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}

          <button type="submit" disabled={loading || !form.buyer_name.trim()}
            className="w-full bg-blue-600 text-white rounded-xl py-3 text-sm font-semibold hover:bg-blue-700 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition-colors mt-1">
            {loading ? "Creating…" : "Add to Pipeline"}
          </button>
        </form>
      </div>
    </div>
  );
}
