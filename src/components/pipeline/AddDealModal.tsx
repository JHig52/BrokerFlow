"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { Deal, StageId, PropertyType } from "@/types/deals";
import Sheet from "@/components/ui/Sheet";
import { TextField, SelectField } from "@/components/ui/Field";
import { Switch } from "@/components/ui/Switch";
import { findMatchingContact } from "@/lib/contacts/matchContact";

interface ContactSuggestion {
  id: string;
  full_name: string;
  phone?: string;
  email?: string;
  occupation?: string;
  deals?: { id: string; stage: string; developer?: string; project?: string }[];
}

interface LotCategoryOption {
  id: string;
  label: string;
}

interface ProjectOption {
  id: string;
  developer: string;
  name: string;
  lot_categories: LotCategoryOption[];
}

interface Props {
  onClose: () => void;
  onDealAdded: (deal: Deal) => void;
}

const PROPERTY_TYPES: { value: PropertyType; label: string }[] = [
  { value: "condo",      label: "Condo"       },
  { value: "house_lot",  label: "House & Lot"  },
  { value: "lot_only",   label: "Lot Only"     },
  { value: "commercial", label: "Commercial"   },
];

const FINANCING_OPTIONS = [
  { value: "bank_loan", label: "Bank Loan" },
  { value: "in_house",  label: "In-House" },
  { value: "pagibig",   label: "Gov't Loan" },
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

// Bespoke rows (typeahead, prefix math, segmented-button groups) that don't
// fit Field.tsx's TextField/SelectField shape reuse this same label pattern
// so they read consistently next to the real Field components.
function FieldRow({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block mb-1.5" style={{ font: "var(--text-label)", color: "var(--ds-text-heading)" }}>
        {label} {required && <span style={{ color: "var(--ds-danger-text)" }}>*</span>}
      </label>
      {children}
    </div>
  );
}

const BESPOKE_INPUT_STYLE: React.CSSProperties = {
  width: "100%",
  minHeight: "var(--ds-field-min-h)",
  borderRadius: "var(--ds-field-radius)",
  border: "1px solid var(--ds-field-border)",
  padding: "var(--ds-field-pad-y) var(--ds-field-pad-x)",
  fontSize: "16px",
  color: "var(--ds-text-heading)",
  background: "var(--ds-field-bg)",
};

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
  const phoneTimer  = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [propertyType, setPropertyType] = useState<PropertyType>("condo");

  // Optional inventory link — lets the agent tie this deal to a real lot
  // category so its availability count reflects the reservation automatically.
  const [projectOptions, setProjectOptions] = useState<ProjectOption[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selectedLotCategoryId, setSelectedLotCategoryId] = useState("");

  useEffect(() => {
    fetch("/api/projects")
      .then((res) => (res.ok ? res.json() : []))
      .then((data: ProjectOption[]) => setProjectOptions(data ?? []))
      .catch(() => {});
  }, []);

  const selectedProject = projectOptions.find((p) => p.id === selectedProjectId);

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

  // Check phone for duplicate contact.
  //
  // This deliberately fetches the contact list and matches locally rather than
  // querying `?q=<digits>`. Phone numbers are stored as the agent typed them —
  // "+63 917 123 4567" alongside "+639128312312" — so the server's ilike
  // search on a digits-only string matches almost nothing. The previous version
  // did exactly that and could never fire for any formatted number, which is
  // worse than no check: a silent miss reads as "no duplicate".
  //
  // normalizePhone/findMatchingContact are the same helpers POST /api/deals
  // uses to auto-link a contact on submit, so this warning now agrees with what
  // the server will actually do.
  //
  // Fetching the whole list is fine at beta scale (tens of contacts) and is
  // debounced behind a 10-digit minimum. If contact counts grow, move the
  // normalised comparison into the API instead of widening this fetch.
  const checkPhoneDup = useCallback(async (phone: string) => {
    if (linkedContact || phone.length < 10) { setDupWarning(null); return; }
    try {
      const res = await fetch("/api/contacts");
      if (!res.ok) return;
      const data: ContactSuggestion[] = await res.json();
      const matchId = findMatchingContact(phone, data);
      const match = matchId ? data.find((c) => c.id === matchId) : null;
      if (match) {
        setDupWarning(`Possible duplicate: ${match.full_name} already has this number`);
        setSuggestions([match]);
        setShowSuggestions(true);
      } else {
        setDupWarning(null);
      }
    } catch { /* silent — a failed dup check must never block deal entry */ }
  }, [linkedContact]);

  function handleNameChange(val: string) {
    set("buyer_name", val);
    setLinkedContact(null);
    setDupWarning(null);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => searchByName(val), 280);
  }

  // Duplicate-contact detection. checkPhoneDup and the warning it feeds were
  // both already written, and dupWarning is rendered below — but nothing ever
  // called it, so the warning could never fire. Debounced like the name search
  // so it doesn't issue a request per keystroke.
  function handlePhoneChange(val: string) {
    set("buyer_phone", val);
    if (phoneTimer.current) clearTimeout(phoneTimer.current);
    phoneTimer.current = setTimeout(() => checkPhoneDup(val), 280);
  }

  function selectContact(c: ContactSuggestion) {
    setLinkedContact(c);
    set("buyer_name", c.full_name);
    if (c.phone) set("buyer_phone", c.phone);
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

  // Sheet already owns body-scroll-lock, Esc-to-close, and an initial focus
  // move — but its "first focusable element" is the Property Type buttons,
  // not the name field. Re-focus the name input after Sheet's own effect
  // commits (child effects run before this parent effect) to keep the exact
  // pre-existing autofocus target.
  useEffect(() => {
    firstInputRef.current?.focus();
  }, []);

  function set(field: keyof typeof form, value: string | boolean) {
    setForm((p) => ({ ...p, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return; // Enter-key resubmission while a request is already in flight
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
    if (selectedLotCategoryId) payload.lot_category_id = selectedLotCategoryId;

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
    <Sheet open onClose={onClose} title="New Deal">
      <form onSubmit={handleSubmit}
        className="px-5 pt-4 space-y-3.5"
        style={{ paddingBottom: "max(24px, calc(env(safe-area-inset-bottom) + 16px))" }}>

        {/* Property Type */}
        <div>
          <label className="block mb-1.5" style={{ font: "var(--text-label)", color: "var(--ds-text-heading)" }}>Property Type</label>
          <div className="grid grid-cols-4 gap-1.5">
            {PROPERTY_TYPES.map((pt) => (
              <button key={pt.value} type="button" onClick={() => setPropertyType(pt.value)}
                className="flex flex-col items-center gap-1 py-2 rounded-xl text-xs font-medium border transition-colors"
                style={
                  propertyType === pt.value
                    ? { background: "var(--ds-brand)", borderColor: "var(--ds-brand)", color: "#fff" }
                    : { borderColor: "var(--ds-border)", color: "var(--ds-text-body)", background: "var(--ds-bg-soft)" }
                }>
                <span className="leading-none text-center" style={{ fontSize: "10px" }}>{pt.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Client Name with contact type-ahead */}
        <FieldRow label="Client Name" required>
          <div className="relative">
            {linkedContact ? (
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg border" style={{ borderColor: "var(--ds-brand-medium)", background: "var(--ds-brand-softer)" }}>
                <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0" style={{ background: "var(--ds-brand-medium)" }}>
                  <span className="text-[9px] font-bold" style={{ color: "var(--ds-brand)" }}>{initials(linkedContact.full_name)}</span>
                </div>
                <span className="flex-1 text-sm font-semibold truncate" style={{ color: "var(--ds-brand)" }}>{linkedContact.full_name}</span>
                <span className="text-[10px] shrink-0" style={{ color: "var(--ds-brand)" }}>linked</span>
                <button type="button" onClick={unlinkContact}
                  className="ml-1 transition-colors" style={{ color: "var(--ds-brand-medium)" }} aria-label="Unlink contact">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ) : (
              <input
                ref={(el) => { (firstInputRef as React.MutableRefObject<HTMLInputElement | null>).current = el; (nameInputRef as React.MutableRefObject<HTMLInputElement | null>).current = el; }}
                type="text" placeholder="e.g. Jordan Smith"
                value={form.buyer_name}
                onChange={(e) => handleNameChange(e.target.value)}
                onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
                style={BESPOKE_INPUT_STYLE} required autoComplete="off" />
            )}

            {/* Suggestions dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <div ref={suggestionRef}
                className="absolute top-full left-0 right-0 mt-1 rounded-xl border overflow-hidden z-50"
                style={{ background: "var(--ds-bg)", borderColor: "var(--ds-border)", boxShadow: "var(--shadow-lg)" }}>
                <p className="uppercase px-3 pt-2 pb-1" style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--tracking-widest)", color: "var(--ds-text-subtle)" }}>Existing contacts</p>
                {suggestions.map((c) => {
                  const latestDeal = c.deals?.[0];
                  return (
                    <button key={c.id} type="button"
                      onMouseDown={(e) => { e.preventDefault(); selectContact(c); }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 transition-colors text-left pointer-fine:hover:bg-[var(--ds-brand-softer)]">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0" style={{ background: "var(--ds-brand-soft)" }}>
                        <span className="text-xs font-bold" style={{ color: "var(--ds-brand)" }}>{initials(c.full_name)}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate" style={{ color: "var(--ds-text-heading)" }}>{c.full_name}</p>
                        <p className="text-xs truncate" style={{ color: "var(--ds-text-subtle)" }}>{c.phone ?? c.email ?? "No contact info"}</p>
                      </div>
                      {latestDeal && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0" style={{ background: "var(--ds-brand-soft)", color: "var(--ds-brand)" }}>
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
            <p className="mt-1.5 text-xs rounded-lg px-3 py-1.5 flex items-start gap-1.5" style={{ color: "var(--ds-warning-text)", background: "var(--ds-warning-bg)", border: "1px solid var(--ds-warning-border)" }}>
              <svg className="w-3.5 h-3.5 shrink-0 mt-px" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
              </svg>
              {dupWarning}
            </p>
          )}
        </FieldRow>

        {/* Phone */}
        <TextField
          label="Phone Number"
          type="tel"
          placeholder="e.g. +1 555 000 0000"
          value={form.buyer_phone}
          onChange={handlePhoneChange}
          readOnly={!!linkedContact}
          disabled={!!linkedContact}
        />

        {/* Developer */}
        <div>
          <TextField
            label="Developer"
            list="dev-list"
            placeholder="e.g. SMDC, Ayala Land…"
            value={form.developer}
            onChange={(v) => set("developer", v)}
          />
          <datalist id="dev-list">
            {COMMON_DEVELOPERS.map((d) => <option key={d} value={d} />)}
          </datalist>
        </div>

        {/* Project / Unit */}
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label={propertyType === "lot_only" ? "Subdivision" : "Project / Building"}
            placeholder={propertyType === "lot_only" ? "e.g. Vermosa" : "e.g. Shore Residences"}
            value={form.project}
            onChange={(v) => set("project", v)}
          />
          <TextField
            label={propertyType === "lot_only" ? "Block & Lot" : "Unit No."}
            placeholder={propertyType === "lot_only" ? "Blk 3 Lot 5" : "e.g. 12B"}
            value={propertyType === "lot_only" ? form.block_no : form.unit_no}
            onChange={(v) => set(propertyType === "lot_only" ? "block_no" : "unit_no", v)}
          />
        </div>

        {/* Optional inventory link — ties this deal to a real lot category so
            availability reflects the reservation automatically. */}
        {projectOptions.length > 0 && (
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Link to Inventory (optional)"
              value={selectedProjectId}
              onChange={(v) => { setSelectedProjectId(v); setSelectedLotCategoryId(""); }}
              options={[
                { value: "", label: "None" },
                ...projectOptions.map((p) => ({ value: p.id, label: `${p.developer} · ${p.name}` })),
              ]}
            />
            <SelectField
              label="Lot Type"
              value={selectedLotCategoryId}
              onChange={setSelectedLotCategoryId}
              disabled={!selectedProject}
              options={[
                { value: "", label: "None" },
                ...(selectedProject?.lot_categories ?? []).map((c) => ({ value: c.id, label: c.label })),
              ]}
            />
          </div>
        )}

        {/* ── Condo-specific fields ── */}
        {propertyType === "condo" && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Tower Name" placeholder="e.g. Tower A" value={form.tower_name}
                onChange={(v) => set("tower_name", v)} />
              <TextField label="Floor Level" placeholder="e.g. 12th Floor" value={form.floor_level}
                onChange={(v) => set("floor_level", v)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <SelectField
                label="Unit Type"
                value={form.unit_type}
                onChange={(v) => set("unit_type", v)}
                options={[{ value: "", label: "Select…" }, ...UNIT_TYPES.map((u) => ({ value: u, label: u }))]}
              />
              <TextField label="Unit Area (sqm)" type="number" inputMode="decimal" placeholder="e.g. 32"
                value={form.lot_area_sqm} onChange={(v) => set("lot_area_sqm", v)} min={0} />
            </div>
            <Switch on={form.parking_included} onToggle={() => set("parking_included", !form.parking_included)} label="Parking slot included" />
          </>
        )}

        {/* ── House & Lot fields ── */}
        {propertyType === "house_lot" && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Lot Area (sqm)" type="number" inputMode="decimal" placeholder="e.g. 120"
                value={form.lot_area_sqm} onChange={(v) => set("lot_area_sqm", v)} min={0} />
              <TextField label="Floor Area (sqm)" type="number" inputMode="decimal" placeholder="e.g. 80"
                value={form.floor_area_sqm} onChange={(v) => set("floor_area_sqm", v)} min={0} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <TextField label="Bedrooms" type="number" inputMode="numeric" placeholder="3"
                value={form.bedrooms} onChange={(v) => set("bedrooms", v)} min={0} max={20} />
              <TextField label="Bathrooms" type="number" inputMode="numeric" placeholder="2"
                value={form.bathrooms} onChange={(v) => set("bathrooms", v)} min={0} max={20} />
              <TextField label="Storeys" type="number" inputMode="numeric" placeholder="2"
                value={form.storeys} onChange={(v) => set("storeys", v)} min={1} max={10} />
            </div>
          </>
        )}

        {/* ── Lot Only fields ── */}
        {propertyType === "lot_only" && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Lot Area (sqm)" type="number" inputMode="decimal" placeholder="e.g. 200"
                value={form.lot_area_sqm} onChange={(v) => set("lot_area_sqm", v)} min={0} />
              <TextField
                label="Price / sqm (₱)"
                placeholder="0" prefix="₱" money
                value={form.price_per_sqm}
                onChange={(v) => set("price_per_sqm", v)}
              />
            </div>
            <FieldRow label="Lot Classification">
              <div className="grid grid-cols-3 gap-2">
                {LOT_CLASSIFICATIONS.map((lc) => (
                  <button key={lc.value} type="button" onClick={() => set("lot_classification", lc.value)}
                    className="py-2 rounded-lg text-xs font-medium border transition-colors"
                    style={
                      form.lot_classification === lc.value
                        ? { background: "var(--ds-brand)", borderColor: "var(--ds-brand)", color: "#fff" }
                        : { borderColor: "var(--ds-border-medium)", color: "var(--ds-text-body)" }
                    }>
                    {lc.label}
                  </button>
                ))}
              </div>
            </FieldRow>
            <div className="grid grid-cols-2 gap-3 items-end">
              <TextField label="TCT / CCT No. (optional)" placeholder="e.g. TCT-12345" value={form.tct_cct}
                onChange={(v) => set("tct_cct", v)} />
              <div className="pb-3">
                <Switch on={form.corner_lot} onToggle={() => set("corner_lot", !form.corner_lot)} label="Corner lot" />
              </div>
            </div>
          </>
        )}

        {/* Financing Type */}
        <FieldRow label="Financing Type">
          <div className="grid grid-cols-3 gap-2">
            {FINANCING_OPTIONS.map((opt) => (
              <button key={opt.value} type="button" onClick={() => set("financing_type", opt.value)}
                className="py-2 rounded-lg text-xs font-medium border transition-colors"
                style={
                  form.financing_type === opt.value
                    ? { background: "var(--ds-brand)", borderColor: "var(--ds-brand)", color: "#fff" }
                    : { borderColor: "var(--ds-border-medium)", color: "var(--ds-text-body)" }
                }>
                {opt.label}
              </button>
            ))}
          </div>
        </FieldRow>

        {/* Unit Price */}
        <TextField
          label={propertyType === "lot_only" ? "Total Price (₱, auto-computed)" : "Unit Price (₱)"}
          placeholder="0" prefix="₱" money
          value={form.unit_price}
          onChange={(v) => set("unit_price", v)}
          readOnly={propertyType === "lot_only" && !!form.lot_area_sqm && !!form.price_per_sqm}
          disabled={propertyType === "lot_only" && !!form.lot_area_sqm && !!form.price_per_sqm}
        />

        {error && <p className="text-sm rounded-lg px-3 py-2" style={{ color: "var(--ds-danger-text)", background: "var(--ds-danger-bg)" }}>{error}</p>}

        <button type="submit" disabled={loading || !form.buyer_name.trim()}
          className="w-full text-white rounded-xl py-3 text-sm font-semibold active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition-colors mt-1"
          style={{ background: "var(--ds-brand)" }}>
          {loading ? "Creating…" : "Add to Pipeline"}
        </button>
      </form>
    </Sheet>
  );
}
