"use client";

import { useState, useRef } from "react";
import Sheet from "@/components/ui/Sheet";
import Card from "@/components/ui/Card";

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
    <Sheet open onClose={onClose} title="Import Inventory CSV" size="lg">
      <div className="px-5 py-4">
        <p className="text-xs mb-4" style={{ color: "var(--ds-text-subtle)" }}>
          Columns: developer, project_name, unit_type, floor_level, price, status
        </p>

        {done ? (
          <div className="text-center py-12">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3"
              style={{ background: "var(--ds-success-bg)" }}
            >
              <svg
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
                style={{ color: "var(--ds-success)" }}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="font-semibold" style={{ color: "var(--ds-text-heading)" }}>Imported {importedCount} items</p>
          </div>
        ) : rows.length === 0 ? (
          <div
            onClick={() => fileRef.current?.click()}
            className="rounded-2xl p-10 text-center cursor-pointer transition-colors pointer-fine:hover:border-[var(--ds-brand-medium)]"
            style={{ border: "2px dashed var(--ds-border)" }}
          >
            <svg
              className="w-8 h-8 mx-auto mb-3"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
              style={{ color: "var(--ds-text-subtle)" }}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
              />
            </svg>
            <p className="text-sm font-semibold" style={{ color: "var(--ds-text-heading)" }}>Choose CSV file</p>
            <p className="text-xs mt-1" style={{ color: "var(--ds-text-subtle)" }}>or drag and drop</p>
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
              <p className="text-sm font-semibold" style={{ color: "var(--ds-text-heading)" }}>
                {rows.length} rows from{" "}
                <span className="font-normal" style={{ color: "var(--ds-text-subtle)" }}>{fileName}</span>
              </p>
              <button
                onClick={() => { setRows([]); setFileName(""); }}
                className="text-xs cursor-pointer transition-colors min-h-[44px] flex items-center"
                style={{ color: "var(--ds-text-subtle)" }}
              >
                Change file
              </button>
            </div>
            <Card padding="none" radius="lg">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left" style={{ background: "var(--ds-bg-soft)" }}>
                      {["Developer", "Project", "Type", "Floor", "Price", "Status"].map((h) => (
                        <th key={h} className="px-3 py-2 font-semibold" style={{ color: "var(--ds-text-subtle)" }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.slice(0, 10).map((r, i) => (
                      <tr key={i} style={{ borderTop: "1px solid var(--ds-border)" }}>
                        <td className="px-3 py-2 truncate max-w-[100px]" style={{ color: "var(--ds-text-body)" }}>{r.developer}</td>
                        <td className="px-3 py-2 truncate max-w-[120px]" style={{ color: "var(--ds-text-body)" }}>{r.project_name}</td>
                        <td className="px-3 py-2" style={{ color: "var(--ds-text-subtle)" }}>{r.unit_type}</td>
                        <td className="px-3 py-2" style={{ color: "var(--ds-text-subtle)" }}>{r.floor_level}</td>
                        <td className="px-3 py-2" style={{ color: "var(--ds-text-subtle)" }}>
                          {r.price ? `₱${Number(r.price.replace(/[^0-9.]/g, "")).toLocaleString("en-PH")}` : "—"}
                        </td>
                        <td className="px-3 py-2" style={{ color: "var(--ds-text-subtle)" }}>{r.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {rows.length > 10 && (
                  <p className="px-3 py-2 text-xs" style={{ color: "var(--ds-text-subtle)", background: "var(--ds-bg-soft)" }}>
                    +{rows.length - 10} more rows
                  </p>
                )}
              </div>
            </Card>
          </div>
        )}

        {error && <p className="text-xs mt-3" style={{ color: "var(--ds-danger)" }}>{error}</p>}

        {rows.length > 0 && !done && (
          <div className="pt-4">
            <button
              onClick={handleImport}
              disabled={importing}
              className="w-full py-3 rounded-xl text-white text-sm font-semibold disabled:opacity-60 cursor-pointer active:scale-[0.98] transition-transform min-h-[44px]"
              style={{ background: "var(--ds-brand)" }}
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
    </Sheet>
  );
}
