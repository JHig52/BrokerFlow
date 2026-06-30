"use client";

import { useState, useRef } from "react";
import type { DealContact } from "@/types/deal-detail";
import type { PropertyType } from "@/types/deals";

interface Props {
  dealId: string;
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
    <button onClick={copy} title="Copy" className="ml-1.5 text-gray-300 hover:text-[var(--ds-brand)] transition-colors shrink-0">
      {copied ? (
        <svg className="w-3.5 h-3.5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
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
}

function InlineField({ label, value, fieldKey, onSave, type = "text", multiline, href, suffix, placeholder }: InlineFieldProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);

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

  return (
    <div className="flex gap-3 items-start group/field">
      <span className="text-xs text-gray-400 w-28 shrink-0 pt-0.5">{label}</span>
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
              className="w-full text-sm text-gray-900 border border-[var(--ds-brand-medium)] rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-[var(--ds-brand)] resize-none"
            />
          ) : (
            <input
              ref={inputRef as React.Ref<HTMLInputElement>}
              type={type}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              autoFocus
              className="w-full text-sm text-gray-900 border border-[var(--ds-brand-medium)] rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-[var(--ds-brand)]"
            />
          )
        ) : (
          <div className="flex items-center gap-1">
            <span
              onClick={() => { setDraft(value); setEditing(true); }}
              className={`text-sm cursor-text rounded px-1 -mx-1 hover:bg-[var(--ds-brand-softer)] transition-colors flex-1 min-w-0 ${
                value ? "text-gray-700" : "text-gray-300 italic"
              } ${saving ? "opacity-50" : ""}`}
            >
              {value ? (
                href ? <a href={href} className="text-[var(--ds-brand)] hover:underline" onClick={(e) => e.stopPropagation()}>{value}</a> : value
              ) : (
                <span className="text-gray-300">{placeholder ?? "—"}</span>
              )}
            </span>
            {suffix}
            <button
              onClick={() => { setDraft(value); setEditing(true); }}
              className="opacity-100 sm:opacity-0 group-hover/field:opacity-100 transition-opacity shrink-0 text-gray-300 hover:text-[var(--ds-brand)]"
              title="Edit"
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
      <span className="text-xs text-gray-400 w-28 shrink-0 pt-0.5">{label}</span>
      <span className="text-sm text-gray-700">{value.toLocaleString("en-PH")}{unit ? ` ${unit}` : ""}</span>
    </div>
  );
}

function BoolRow({ label, value }: { label: string; value?: boolean }) {
  if (value == null) return null;
  return (
    <div className="flex gap-3">
      <span className="text-xs text-gray-400 w-28 shrink-0 pt-0.5">{label}</span>
      <span className={`text-sm font-medium ${value ? "text-green-600" : "text-gray-400"}`}>{value ? "Yes" : "No"}</span>
    </div>
  );
}

export default function ContactSection({
  dealId, contact, developer, project, propertyType,
  unitType, floorLevel, unitNo, unitPrice, financingType, reservationFee,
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
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">Buyer Info</h2>
        <div className="space-y-3">
          <InlineField label="Name" value={contact.name} fieldKey="name" onSave={saveField} />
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
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">Property Details</h2>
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
                <span className="text-xs text-gray-400 w-28 shrink-0 pt-0.5">Layout</span>
                <span className="text-sm text-gray-700">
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
                  <span className="text-xs text-gray-400 w-28 shrink-0 pt-0.5">Classification</span>
                  <span className="text-sm text-gray-700 capitalize">{lotClassification}</span>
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
              suffix={<span className="text-xs text-gray-400 shrink-0">PHP</span>}
            />
          )}
          <div className="flex gap-3">
            <span className="text-xs text-gray-400 w-28 shrink-0 pt-0.5">Financing</span>
            <span className="text-sm text-gray-700">{FINANCING_LABEL[financingType] ?? financingType}</span>
          </div>
          {reservationFee && (
            <div className="flex gap-3">
              <span className="text-xs text-gray-400 w-28 shrink-0 pt-0.5">Reservation Fee</span>
              <span className="text-sm text-gray-700">₱{reservationFee.toLocaleString("en-PH")}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
