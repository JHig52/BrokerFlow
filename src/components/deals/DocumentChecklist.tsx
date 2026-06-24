"use client";

import { useState } from "react";
import { DOC_ITEMS, type FinancingType } from "@/types/deal-detail";

interface Props {
  financingType: FinancingType;
  initialChecked: string[];
  dealId?: string;
  onSave?: (checkedDocs: string[], label: string, checked: boolean) => Promise<void>;
}

export default function DocumentChecklist({ financingType, initialChecked, onSave }: Props) {
  const [checked, setChecked] = useState<Set<string>>(new Set(initialChecked));
  const [saving, setSaving] = useState(false);
  const docs = DOC_ITEMS[financingType];
  const received = docs.filter((d) => checked.has(d.id)).length;
  const total = docs.length;
  const pct = Math.round((received / total) * 100);

  async function toggle(id: string, label: string) {
    const next = new Set(checked);
    const nowChecked = !next.has(id);
    if (nowChecked) next.add(id);
    else next.delete(id);
    setChecked(next);

    if (onSave) {
      setSaving(true);
      try {
        await onSave([...next], label, nowChecked);
      } catch {
        setChecked(checked);
      } finally {
        setSaving(false);
      }
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Document Checklist</h2>
        <div className="flex items-center gap-2">
          {saving && <span className="text-xs text-gray-400">Saving…</span>}
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
            pct === 100 ? "bg-green-100 text-green-700" : "bg-orange-100 text-orange-700"
          }`}>
            {received}/{total} received
          </span>
        </div>
      </div>

      <div className="h-1.5 bg-gray-100 rounded-full mb-5 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${pct === 100 ? "bg-green-500" : "bg-[var(--ds-brand)]"}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <ul className="space-y-2.5">
        {docs.map((doc) => {
          const isChecked = checked.has(doc.id);
          return (
            <li key={doc.id}>
              <label className="flex items-start gap-3 cursor-pointer group">
                <div className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
                  isChecked ? "bg-[var(--ds-brand)] border-[var(--ds-brand)]" : "border-gray-300 group-hover:border-[var(--ds-brand-medium)]"
                }`}>
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={isChecked}
                    onChange={() => toggle(doc.id, doc.label)}
                  />
                  {isChecked && (
                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                    </svg>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <span className={`text-sm leading-tight ${isChecked ? "line-through text-gray-400" : "text-gray-700"}`}>
                    {doc.label}
                  </span>
                  {!doc.required && <span className="ml-2 text-xs text-gray-300">optional</span>}
                </div>
              </label>
            </li>
          );
        })}
      </ul>

      {pct === 100 && (
        <div className="mt-5 flex items-center gap-2 text-green-700 bg-green-50 rounded-xl px-4 py-3">
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
          <span className="text-sm font-medium">All documents received — ready to proceed!</span>
        </div>
      )}
    </div>
  );
}
