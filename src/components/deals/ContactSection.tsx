"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import type { DealContact } from "@/types/deal-detail";
import type { PropertyType } from "@/types/deals";
import { formatWithCursor } from "@/lib/moneyInput";

interface Props {
  dealId: string;
  contactId?: string;
  contact: DealContact;
  developer: string;
  project: string;
  propertyType: PropertyType;
  unitType: string;
  floorLevel: string;
  unitNo: string;
  unitPrice: number;
  financingType: string;
  reservationFee?: number;
  notes?: string;
  // Property-type-specific
  towerName?: string;
  parkingIncluded?: boolean;
  lotAreaSqm?: number;
  floorAreaSqm?: number;
  bedrooms?: number;
  bathrooms?: number;
  storeys?: number;
  pricePerSqm?: number;
  lotClassification?: string;
  cornerLot?: boolean;
  tctCct?: string;
  blockNo?: string;
  onUpdate: (fields: Record<string, unknown>) => Promise<void>;
}

const FINANCING_LABEL: Record<string, string> = {
  bank_loan: "Bank Loan",
  in_house:  "In-House Financing",
  pagibig:   "Gov't Loan",
};

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  }
  return (
    <button
      onClick={copy}
      title="Copy"
      aria-label="Copy"
      className="ml-1.5 transition-colors shrink-0"
      style={{ color: copied ? "var(--ds-success)" : "var(--ds-text-subtle)" }}
    >
      {copied ? (
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      ) : (
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      )}
    </button>
  );
}

interface InlineFieldProps {
  label: string;
  value: string;
  fieldKey: string;
  onSave: (key: string, value: string) => Promise<void>;
  type?: string;
  multiline?: boolean;
  href?: string;
  suffix?: React.ReactNode;
  placeholder?: string;
  /** Live thousands-separator formatting as the user edits (decimals preserved exactly). */
  moneyFormat?: boolean;
}

function InlineField({ label, value, fieldKey, onSave, type = "text", multiline, href, suffix, placeholder, moneyFormat }: InlineFieldProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);

  function handleMoneyChange(e: React.ChangeEvent<HTMLInputElement>) {
    const el = e.target;
    const { formatted, cursor } = formatWithCursor(el.value, el.selectionStart ?? el.value.length);
    setDraft(formatted);
    requestAnimationFrame(() => inputRef.current?.setSelectionRange(cursor, cursor));
  }

  async function handleBlur() {
    setEditing(false);
    const trimmed = draft.trim();
    if (trimmed === value) return;
    setSaving(true);
    await onSave(fieldKey, trimmed).catch(() => setDraft(value));
    setSaving(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !multiline) { e.preventDefault(); inputRef.current?.blur(); }
    if (e.key === "Escape") { setDraft(value); setEditing(false); }
  }

  // Uses the F-05 field tokens directly (not the Field.tsx wrapper components,
  // whose baked-in FieldLabel would duplicate this row's own left-side label) —
  // same visual contract, different layout: label-left/value-right, not
  // label-above-input.
  const fieldStyle: React.CSSProperties = {
    minHeight: "var(--ds-field-min-h)",
    background: "var(--ds-field-bg)",
    border: "1px solid var(--ds-field-border-focus)",
    borderRadius: "var(--ds-field-radius)",
    boxShadow: "var(--ds-field-ring)",
    color: "var(--ds-text-heading)",
    fontSize: "16px",
    padding: "6px 8px",
  };

  return (
    <div className="flex gap-3 items-start group/field">
      <span className="text-xs w-28 shrink-0 pt-0.5" style={{ color: "var(--ds-text-subtle)" }}>{label}</span>
      <div className="flex-1 min-w-0">
        {editing ? (
          multiline ? (
            <textarea
              ref={inputRef as React.Ref<HTMLTextAreaElement>}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              autoFocus
              rows={2}
              className="w-full text-sm resize-none focus:outline-none"
              style={fieldStyle}
            />
          ) : (
            <input
              ref={inputRef as React.Ref<HTMLInputElement>}
              type={type}
              inputMode={moneyFormat ? "decimal" : undefined}
              value={draft}
              onChange={moneyFormat ? handleMoneyChange : (e) => setDraft(e.target.value)}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              autoFocus
              className="w-full text-sm focus:outline-none"
              style={fieldStyle}
            />
          )
        ) : (
          <div className="flex items-center gap-1">
            <span
              onClick={() => { setDraft(value); setEditing(true); }}
              className="text-sm cursor-text rounded px-1 -mx-1 transition-colors flex-1 min-w-0 pointer-fine:hover:bg-[var(--ds-brand-softer)]"
              style={{ color: value ? "var(--ds-text-body)" : "var(--ds-text-subtle)", opacity: saving ? 0.5 : 1 }}
            >
              {value ? (
                href ? <a href={href} style={{ color: "var(--ds-brand)" }} className="pointer-fine:hover:underline" onClick={(e) => e.stopPropagation()}>{value}</a> : value
              ) : (
                <span style={{ color: "var(--ds-text-subtle)" }}>{placeholder ?? "—"}</span>
              )}
            </span>
            {suffix}
            <button
              onClick={() => { setDraft(value); setEditing(true); }}
              className="pointer-fine:opacity-0 pointer-fine:group-hover/field:opacity-100 transition-opacity shrink-0"
              style={{ color: "var(--ds-text-subtle)" }}
              title="Edit"
              aria-label={`Edit ${label}`}
            >
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function NumericRow({ label, value, unit }: { label: string; value?: number; unit?: string }) {
  if (value == null) return null;
  return (
    <div className="flex gap-3">
      <span className="text-xs w-28 shrink-0 pt-0.5" style={{ color: "var(--ds-text-subtle)" }}>{label}</span>
      <span className="text-sm" style={{ color: "var(--ds-text-body)" }}>{value.toLocaleString("en-PH")}{unit ? ` ${unit}` : ""}</span>
    </div>
  );
}

function BoolRow({ label, value }: { label: string; value?: boolean }) {
  if (value == null) return null;
  return (
    <div className="flex gap-3">
      <span className="text-xs w-28 shrink-0 pt-0.5" style={{ color: "var(--ds-text-subtle)" }}>{label}</span>
      <span className="text-sm font-medium" style={{ color: value ? "var(--ds-success-text)" : "var(--ds-text-subtle)" }}>{value ? "Yes" : "No"}</span>
    </div>
  );
}

export default function ContactSection({
  dealId, contactId, contact, developer, project, propertyType,
  unitType, floorLevel, unitNo, unitPrice, financingType, reservationFee, notes,
  towerName, parkingIncluded, lotAreaSqm, floorAreaSqm,
  bedrooms, bathrooms, storeys, pricePerSqm, lotClassification, cornerLot, tctCct, blockNo,
  onUpdate,
}: Props) {
  async function saveField(key: string, value: string) {
    // Map display keys to DB field names
    const dbKey: Record<string, string> = {
      name:       "buyer_name",
      phone:      "buyer_phone",
      altPhone:   "buyer_alt_phone",
      email:      "buyer_email",
      occupation: "buyer_occupation",
      address:    "buyer_address",
      unitPrice:  "unit_price",
    };
    const field = dbKey[key] ?? key;

    let sendValue: unknown = value;
    if (field === "unit_price") {
      const php = parseFloat(value.replace(/,/g, ""));
      sendValue = isNaN(php) ? null : Math.round(php * 100);
    }

    await onUpdate({ [field]: sendValue });
  }

  return (
    <div className="space-y-4">
      {/* ── Buyer Info ── */}
      <div className="rounded-2xl border p-5" style={{ background: "var(--ds-bg)", borderColor: "var(--ds-border)" }}>
        <h2 className="uppercase mb-3" style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--tracking-widest)", color: "var(--ds-text-subtle)" }}>Buyer Info</h2>
        <div className="space-y-3">
          <InlineField label="Name" value={contact.name} fieldKey="name" onSave={saveField} />
          {contactId && (
            <Link
              href={`/dashboard/contacts/${contactId}`}
              className="text-xs font-medium underline underline-offset-2"
              style={{ color: "var(--ds-brand)" }}
            >
              View full contact →
            </Link>
          )}
          <InlineField
            label="Mobile"
            value={contact.phone}
            fieldKey="phone"
            onSave={saveField}
            type="tel"
            href={contact.phone ? `tel:${contact.phone}` : undefined}
            suffix={contact.phone ? <CopyButton text={contact.phone} /> : undefined}
          />
          <InlineField
            label="Alt Mobile"
            value={contact.altPhone ?? ""}
            fieldKey="altPhone"
            onSave={saveField}
            type="tel"
            href={contact.altPhone ? `tel:${contact.altPhone}` : undefined}
            suffix={contact.altPhone ? <CopyButton text={contact.altPhone} /> : undefined}
            placeholder="Add alt number"
          />
          <InlineField
            label="Email"
            value={contact.email ?? ""}
            fieldKey="email"
            onSave={saveField}
            type="email"
            href={contact.email ? `mailto:${contact.email}` : undefined}
            placeholder="Add email"
          />
          <InlineField label="Occupation" value={contact.occupation ?? ""} fieldKey="occupation" onSave={saveField} placeholder="Add occupation" />
          <InlineField label="Address" value={contact.address ?? ""} fieldKey="address" onSave={saveField} multiline placeholder="Add address" />
        </div>
      </div>

      {/* ── Property Details ── */}
      <div className="rounded-2xl border p-5" style={{ background: "var(--ds-bg)", borderColor: "var(--ds-border)" }}>
        <h2 className="uppercase mb-3" style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--tracking-widest)", color: "var(--ds-text-subtle)" }}>Property Details</h2>
        <div className="space-y-3">
          <InlineField label="Developer" value={developer} fieldKey="developer" onSave={saveField} />
          <InlineField label="Project" value={project} fieldKey="project" onSave={saveField} />

          {/* Condo-specific */}
          {propertyType === "condo" && (
            <>
              {towerName !== undefined && <InlineField label="Tower" value={towerName} fieldKey="tower_name" onSave={saveField} />}
              <InlineField label="Floor Level" value={floorLevel} fieldKey="floor_level" onSave={saveField} />
              <InlineField label="Unit No." value={unitNo} fieldKey="unit_no" onSave={saveField} />
              <InlineField label="Unit Type" value={unitType} fieldKey="unit_type" onSave={saveField} />
              <NumericRow label="Area" value={lotAreaSqm} unit="sqm" />
              <BoolRow label="Parking" value={parkingIncluded} />
            </>
          )}

          {/* House & Lot */}
          {propertyType === "house_lot" && (
            <>
              <NumericRow label="Lot Area" value={lotAreaSqm} unit="sqm" />
              <NumericRow label="Floor Area" value={floorAreaSqm} unit="sqm" />
              <div className="flex gap-3">
                <span className="text-xs w-28 shrink-0 pt-0.5" style={{ color: "var(--ds-text-subtle)" }}>Layout</span>
                <span className="text-sm" style={{ color: "var(--ds-text-body)" }}>
                  {[bedrooms && `${bedrooms}BR`, bathrooms && `${bathrooms}BA`, storeys && `${storeys} storey${storeys > 1 ? "s" : ""}`]
                    .filter(Boolean).join(" · ") || "—"}
                </span>
              </div>
            </>
          )}

          {/* Lot Only */}
          {propertyType === "lot_only" && (
            <>
              <InlineField label="Block & Lot" value={blockNo ?? ""} fieldKey="block_no" onSave={saveField} />
              <NumericRow label="Lot Area" value={lotAreaSqm} unit="sqm" />
              {pricePerSqm && <NumericRow label="Price / sqm" value={pricePerSqm} />}
              {lotClassification && (
                <div className="flex gap-3">
                  <span className="text-xs w-28 shrink-0 pt-0.5" style={{ color: "var(--ds-text-subtle)" }}>Classification</span>
                  <span className="text-sm capitalize" style={{ color: "var(--ds-text-body)" }}>{lotClassification}</span>
                </div>
              )}
              <BoolRow label="Corner Lot" value={cornerLot} />
              {tctCct && <InlineField label="TCT / CCT" value={tctCct} fieldKey="tct_cct" onSave={saveField} />}
            </>
          )}

          {/* Commercial */}
          {propertyType === "commercial" && (
            <>
              <InlineField label="Unit No." value={unitNo} fieldKey="unit_no" onSave={saveField} />
              <InlineField label="Floor Level" value={floorLevel} fieldKey="floor_level" onSave={saveField} />
              <NumericRow label="Area" value={lotAreaSqm} unit="sqm" />
            </>
          )}

          {unitPrice > 0 && (
            <InlineField
              label="Unit Price"
              value={unitPrice.toLocaleString("en-PH")}
              fieldKey="unitPrice"
              onSave={saveField}
              type="text"
              moneyFormat
              suffix={<span className="text-xs shrink-0" style={{ color: "var(--ds-text-subtle)" }}>PHP</span>}
            />
          )}
          <div className="flex gap-3">
            <span className="text-xs w-28 shrink-0 pt-0.5" style={{ color: "var(--ds-text-subtle)" }}>Financing</span>
            <span className="text-sm" style={{ color: "var(--ds-text-body)" }}>{FINANCING_LABEL[financingType] ?? financingType}</span>
          </div>
          {reservationFee && (
            <div className="flex gap-3">
              <span className="text-xs w-28 shrink-0 pt-0.5" style={{ color: "var(--ds-text-subtle)" }}>Reservation Fee</span>
              <span className="text-sm" style={{ color: "var(--ds-text-body)" }}>₱{reservationFee.toLocaleString("en-PH")}</span>
            </div>
          )}
          <InlineField label="Notes" value={notes ?? ""} fieldKey="notes" onSave={saveField} multiline placeholder="Add notes" />
        </div>
      </div>
    </div>
  );
}
