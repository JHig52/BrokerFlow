"use client";

import { useState, useRef } from "react";

// Expected CSV columns (case-insensitive match):
// developer, project_name, unit_type, floor_level, price, status, notes
interface ParsedRow {
  developer: string;
  project_name: string;
  unit_type: string;
  floor_level: string;
  price: string;
  status: string;
  notes: string;
}

function parseCSV(text: string): ParsedRow[] {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  return lines.slice(1).map((line) => {
    const vals = line.split(",").map((v) => v.trim().replace(/^"|"$/g, ""));
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = vals[i] ?? ""; });
    return {
      developer:    row.developer    ?? "",
      project_name: row.project_name ?? row.project ?? "",
      unit_type:    row.unit_type    ?? row.type ?? "",
      floor_level:  row.floor_level  ?? row.floor ?? "",
      price:        row.price        ?? "",
      status:       row.status       ?? "available",
      notes:        row.notes        ?? "",
    };
  }).filter((r) => r.developer || r.project_name);
}

interface Props {
  onClose: () => void;
  onImported: () => void;
}

export default function CSVImportModal({ onClose, onImported }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [fileName, setFileName] = useState("");
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [importedCount, setImportedCount] = useState(0);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setError("");
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const parsed = parseCSV(text);
      if (parsed.length === 0) {
        setError("No valid rows found. Check that your CSV has a header row with: developer, project_name, unit_type, floor_level, price, status");
        setRows([]);
      } else {
        setRows(parsed);
      }
    };
    reader.readAsText(file);
  }

  async function handleImport() {
    if (rows.length === 0) return;
    setImporting(true);
    setError("");
    try {
      const importSource = `CSV ${new Date().toLocaleDateString("en-PH")} — ${fileName}`;
      const items = rows.map((r) => ({
        developer:    r.developer,
        project_name: r.project_name,
        unit_type:    r.unit_type   || undefined,
        floor_level:  r.floor_level || undefined,
        // API expects PHP amount; it multiplies by 100 internally
        price:        r.price ? parseFloat(r.price.replace(/[^0-9.]/g, "")) || undefined : undefined,
        status:       r.status || "available",
        notes:        r.notes  || undefined,
      }));
      const res = await fetch("/api/inventory/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items, import_source: importSource }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as { error?: string }).error ?? "Import failed");
      }
      const body = await res.json().catch(() => ({}));
      const count = (body as { imported?: number }).imported ?? rows.length;
      setImportedCount(count);
      setDone(true);
      setTimeout(() => { onImported(); onClose(); }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed. Please try again.");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 cursor-pointer" onClick={onClose} />

      {/* Sheet / dialog */}
      <div className="modal-sheet sm:modal-dialog relative w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-2xl max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
          <div>
            <h3 className="text-base font-bold" style={{ color: "var(--ds-text-heading)" }}>
              Import Inventory CSV
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              Columns: developer, project_name, unit_type, floor_level, price, status
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-600 cursor-pointer transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-offset-1"
            aria-label="Close"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {done ? (
            <div className="text-center py-12">
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3"
                style={{ background: "var(--ds-brand-softer, #ede9ff)" }}
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  style={{ color: "var(--ds-brand, #6C47FF)" }}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="font-semibold text-gray-900">Imported {importedCount} items</p>
            </div>
          ) : rows.length === 0 ? (
            <div
              onClick={() => fileRef.current?.click()}
              className="border-2 border-dashed border-gray-200 rounded-2xl p-10 text-center cursor-pointer hover:border-[var(--ds-brand-medium,#a78bfa)] transition-colors"
            >
              <svg
                className="w-8 h-8 mx-auto mb-3 text-gray-300"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
                />
              </svg>
              <p className="text-sm font-semibold text-gray-700">Choose CSV file</p>
              <p className="text-xs text-gray-400 mt-1">or drag and drop</p>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={handleFile}
              />
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-gray-700">
                  {rows.length} rows from{" "}
                  <span className="text-gray-500 font-normal">{fileName}</span>
                </p>
                <button
                  onClick={() => { setRows([]); setFileName(""); }}
                  className="text-xs text-gray-400 hover:text-gray-600 cursor-pointer transition-colors min-h-[44px] flex items-center"
                >
                  Change file
                </button>
              </div>
              <div className="overflow-x-auto rounded-xl border border-gray-100">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-gray-50 text-left">
                      {["Developer", "Project", "Type", "Floor", "Price", "Status"].map((h) => (
                        <th key={h} className="px-3 py-2 font-semibold text-gray-500">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {rows.slice(0, 10).map((r, i) => (
                      <tr key={i} className="hover:bg-gray-50">
                        <td className="px-3 py-2 text-gray-700 truncate max-w-[100px]">{r.developer}</td>
                        <td className="px-3 py-2 text-gray-700 truncate max-w-[120px]">{r.project_name}</td>
                        <td className="px-3 py-2 text-gray-500">{r.unit_type}</td>
                        <td className="px-3 py-2 text-gray-500">{r.floor_level}</td>
                        <td className="px-3 py-2 text-gray-500">
                          {r.price ? `₱${Number(r.price.replace(/[^0-9.]/g, "")).toLocaleString("en-PH")}` : "—"}
                        </td>
                        <td className="px-3 py-2 text-gray-500">{r.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {rows.length > 10 && (
                  <p className="px-3 py-2 text-xs text-gray-400 bg-gray-50">
                    +{rows.length - 10} more rows
                  </p>
                )}
              </div>
            </div>
          )}

          {error && <p className="text-xs text-red-500 mt-3">{error}</p>}
        </div>

        {/* Footer */}
        {rows.length > 0 && !done && (
          <div className="px-5 py-4 border-t border-gray-100 shrink-0">
            <button
              onClick={handleImport}
              disabled={importing}
              className="w-full py-3 rounded-xl text-white text-sm font-semibold disabled:opacity-60 cursor-pointer active:scale-[0.98] transition-transform min-h-[44px] focus:outline-none focus:ring-2 focus:ring-[var(--ds-brand)] focus:ring-offset-2"
              style={{ background: "var(--ds-brand, #6C47FF)" }}
            >
              {importing ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z" />
                  </svg>
                  Importing…
                </span>
              ) : (
                `Import ${rows.length} items`
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
