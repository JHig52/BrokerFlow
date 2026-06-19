# Phase 9E — Inventory CSV Import Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let agents bulk-import inventory units from a CSV file (file picker → parse → preview → confirm upsert), mark batches as verified, and share individual units via Viber/Messenger with a pre-filled message.

**Architecture:** `/api/inventory/import` already exists and accepts a JSON array. The CSV parsing, preview, and share UI are all client-side. A schema migration adds `import_source` and `imported_at` columns. The "Mark all verified" action calls a new PATCH endpoint.

**Tech Stack:** Next.js 16 App Router · TypeScript · Supabase · Tailwind CSS · Vitest

## Global Constraints

- `user_id` never from request body.
- `createAdminClient()` for all writes.
- Mobile-first; touch targets ≥ 44×44px.
- Max 500 rows per import (enforced by existing API).
- Price in the CSV is PHP (pesos) — the existing API converts to centavos on insert.
- Inventory table is shared-read across all authenticated users; only the uploader writes.

---

## File Map

| Action | Path | Responsibility |
|--------|------|----------------|
| Create | `supabase/migrations/012_inventory_import_meta.sql` | Add import_source + imported_at to inventory |
| Create | `src/lib/csv.ts` | Parse CSV text → typed row array + validation |
| Create | `src/app/api/inventory/verify-all/route.ts` | PATCH — mark all user's inventory as verified today |
| Create | `src/components/inventory/CsvImportModal.tsx` | File picker → parse → preview table → confirm |
| Create | `src/components/inventory/ShareInventoryButton.tsx` | Share sheet pre-filled with unit details |
| Modify | `src/app/dashboard/inventory/page.tsx` (or its layout) | Add "Import CSV" button + "Mark all verified" button |
| Create | `src/test/csv.test.ts` | Unit tests for CSV parser |

---

### Task 1: Migration — import metadata columns

**Files:**
- Create: `supabase/migrations/012_inventory_import_meta.sql`

> Check `supabase/migrations/` for the next available number.

- [ ] **Step 1: Write the migration**

Create `supabase/migrations/012_inventory_import_meta.sql`:

```sql
alter table inventory add column if not exists import_source  text;
alter table inventory add column if not exists imported_at    timestamptz;
alter table inventory add column if not exists verified_at    timestamptz;

-- Unique constraint needed for upsert in import route
-- (may already exist — wrapped in DO block to be safe)
do $$ begin
  alter table inventory add constraint inventory_upsert_key
    unique(developer, project_name, unit_type, floor_level);
exception when duplicate_table then null;
          when others then null;
end $$;
```

- [ ] **Step 2: Apply migration**

```bash
npx supabase db push
```

Expected: "Applied migration 012_inventory_import_meta.sql"

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/012_inventory_import_meta.sql
git commit -m "feat(db): add import_source, imported_at, verified_at to inventory"
```

---

### Task 2: CSV parser utility

**Files:**
- Create: `src/lib/csv.ts`
- Create: `src/test/csv.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/test/csv.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { parseCsv, type CsvRow } from "@/lib/csv";

describe("parseCsv", () => {
  it("parses a minimal valid CSV", () => {
    const input = `developer,project_name\nSMDC,Shore Residences`;
    const { rows, errors } = parseCsv(input);
    expect(errors).toHaveLength(0);
    expect(rows).toHaveLength(1);
    expect(rows[0].developer).toBe("SMDC");
    expect(rows[0].project_name).toBe("Shore Residences");
  });

  it("parses price as a number", () => {
    const input = `developer,project_name,price\nSMDC,Shore,5000000`;
    const { rows } = parseCsv(input);
    expect(rows[0].price).toBe(5_000_000);
  });

  it("returns an error for a row missing developer", () => {
    const input = `developer,project_name\n,Shore Residences`;
    const { errors } = parseCsv(input);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("Row 2");
  });

  it("returns an error for a row missing project_name", () => {
    const input = `developer,project_name\nSMDC,`;
    const { errors } = parseCsv(input);
    expect(errors).toHaveLength(1);
  });

  it("trims whitespace from values", () => {
    const input = `developer,project_name\n  SMDC  ,  Shore  `;
    const { rows } = parseCsv(input);
    expect(rows[0].developer).toBe("SMDC");
    expect(rows[0].project_name).toBe("Shore");
  });

  it("handles quoted fields with commas", () => {
    const input = `developer,project_name,unit_type\nSMDC,"Shore, Tower 1",Studio`;
    const { rows } = parseCsv(input);
    expect(rows[0].project_name).toBe("Shore, Tower 1");
  });

  it("ignores empty trailing rows", () => {
    const input = `developer,project_name\nSMDC,Shore\n\n`;
    const { rows } = parseCsv(input);
    expect(rows).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Run to confirm they fail**

```bash
npx vitest run src/test/csv.test.ts
```

Expected: FAIL

- [ ] **Step 3: Create the parser**

Create `src/lib/csv.ts`:

```typescript
export interface CsvRow {
  developer:    string;
  project_name: string;
  unit_type?:   string;
  floor_level?: string;
  price?:       number;
  status?:      string;
}

interface ParseResult {
  rows:   CsvRow[];
  errors: string[];
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') { current += '"'; i++; }
      else inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

const VALID_STATUSES = new Set(["available", "reserved", "sold", "for_lease"]);

export function parseCsv(text: string): ParseResult {
  const lines  = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return { rows: [], errors: ["CSV must have a header row and at least one data row"] };

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, "_"));
  const rows:   CsvRow[] = [];
  const errors: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = splitCsvLine(lines[i]);
    const raw: Record<string, string> = {};
    headers.forEach((h, j) => { raw[h] = values[j]?.trim() ?? ""; });

    if (!raw.developer)    { errors.push(`Row ${i + 1}: developer is required`);    continue; }
    if (!raw.project_name) { errors.push(`Row ${i + 1}: project_name is required`); continue; }

    const row: CsvRow = {
      developer:    raw.developer,
      project_name: raw.project_name,
    };

    if (raw.unit_type)   row.unit_type   = raw.unit_type;
    if (raw.floor_level) row.floor_level = raw.floor_level;
    if (raw.status && VALID_STATUSES.has(raw.status)) row.status = raw.status;

    if (raw.price) {
      const n = parseFloat(raw.price.replace(/,/g, ""));
      if (!isNaN(n) && n >= 0) row.price = n;
    }

    rows.push(row);
  }

  return { rows, errors };
}
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
npx vitest run src/test/csv.test.ts
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/csv.ts src/test/csv.test.ts
git commit -m "feat: add CSV parser with header detection and quoted-field support"
```

---

### Task 3: Verify-all API endpoint

**Files:**
- Create: `src/app/api/inventory/verify-all/route.ts`

- [ ] **Step 1: Create the route**

Create `src/app/api/inventory/verify-all/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

// PATCH /api/inventory/verify-all — set verified_at = now() for all user's inventory rows
// "I've confirmed these prices are still current today"
export async function PATCH() {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = await createAdminClient();

  // inventory is shared-read but needs to be scoped to the user's imports
  // We tag rows by import_source containing the userId (set during import)
  const { error, count } = await admin
    .from("inventory")
    .update({ verified_at: new Date().toISOString(), last_updated: new Date().toISOString() })
    .eq("import_source", `user:${userId}`)
    .select("id", { count: "exact", head: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ verified: count ?? 0 });
}
```

- [ ] **Step 2: Update the import route to tag rows with user**

Open `src/app/api/inventory/import/route.ts`. In the row construction (around line 43), add:

```typescript
import_source: `user:${userId}`,
imported_at:  new Date().toISOString(),
```

So the full row object becomes:

```typescript
const row: Record<string, unknown> = {
  developer:    r.developer.trim().slice(0, 200),
  project_name: r.project_name.trim().slice(0, 200),
  unit_type:    typeof r.unit_type   === "string" ? r.unit_type.trim().slice(0, 100)   || null : null,
  floor_level:  typeof r.floor_level === "string" ? r.floor_level.trim().slice(0, 100) || null : null,
  status:       typeof r.status === "string" && VALID_STATUSES.has(r.status) ? r.status : "available",
  last_updated: new Date().toISOString(),
  import_source: `user:${userId}`,
  imported_at:   new Date().toISOString(),
};
```

- [ ] **Step 3: Commit**

```bash
git add src/app/api/inventory/verify-all/route.ts src/app/api/inventory/import/route.ts
git commit -m "feat: add verify-all endpoint and tag imported rows with user id"
```

---

### Task 4: CsvImportModal component

**Files:**
- Create: `src/components/inventory/CsvImportModal.tsx`

- [ ] **Step 1: Create the modal**

Create `src/components/inventory/CsvImportModal.tsx`:

```typescript
"use client";

import { useState, useRef } from "react";
import { parseCsv, type CsvRow } from "@/lib/csv";

interface Props {
  onClose: () => void;
  onImported: (count: number) => void;
}

function formatPhp(n: number) {
  if (n >= 1_000_000) return `₱${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `₱${(n / 1_000).toFixed(0)}K`;
  return `₱${n.toLocaleString("en-PH")}`;
}

export default function CsvImportModal({ onClose, onImported }: Props) {
  const [rows, setRows]         = useState<CsvRow[]>([]);
  const [errors, setErrors]     = useState<string[]>([]);
  const [fileName, setFileName] = useState("");
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFile(file: File) {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const result = parseCsv(text);
      setRows(result.rows);
      setErrors(result.errors);
    };
    reader.readAsText(file);
  }

  async function handleImport() {
    if (rows.length === 0) return;
    setImporting(true);
    setImportError("");
    const res = await fetch("/api/inventory/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(rows),
    });
    const json = await res.json();
    if (!res.ok) {
      setImportError(json.error ?? "Import failed");
    } else {
      onImported(json.imported);
      onClose();
    }
    setImporting(false);
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-gray-100">
          <div>
            <h2 className="text-base font-bold text-gray-900">Import Inventory CSV</h2>
            <p className="text-xs text-gray-400 mt-0.5">Headers: developer, project_name, unit_type, floor_level, price, status</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* File picker */}
          <div
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-gray-200 rounded-xl p-6 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50/30 transition-colors"
          >
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
            />
            {fileName ? (
              <p className="text-sm font-medium text-gray-700">{fileName}</p>
            ) : (
              <>
                <svg className="w-8 h-8 text-gray-300 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                </svg>
                <p className="text-sm text-gray-500">Tap to choose a CSV file</p>
              </>
            )}
          </div>

          {/* Errors */}
          {errors.length > 0 && (
            <div className="bg-red-50 border border-red-100 rounded-xl p-3 space-y-1">
              <p className="text-xs font-semibold text-red-700">Parse errors — fix and re-upload:</p>
              {errors.map((e, i) => (
                <p key={i} className="text-xs text-red-600">{e}</p>
              ))}
            </div>
          )}

          {/* Preview table */}
          {rows.length > 0 && errors.length === 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-gray-600">{rows.length} row{rows.length !== 1 ? "s" : ""} ready to import</p>
                {rows.length > 5 && <p className="text-xs text-gray-400">Showing first 5</p>}
              </div>
              <div className="overflow-x-auto rounded-xl border border-gray-100">
                <table className="w-full text-xs">
                  <thead className="bg-gray-50">
                    <tr>
                      {["Developer", "Project", "Unit Type", "Floor", "Price", "Status"].map((h) => (
                        <th key={h} className="text-left px-3 py-2 text-gray-500 font-medium whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {rows.slice(0, 5).map((r, i) => (
                      <tr key={i} className="bg-white">
                        <td className="px-3 py-2 text-gray-800 whitespace-nowrap">{r.developer}</td>
                        <td className="px-3 py-2 text-gray-800 whitespace-nowrap">{r.project_name}</td>
                        <td className="px-3 py-2 text-gray-500">{r.unit_type ?? "—"}</td>
                        <td className="px-3 py-2 text-gray-500">{r.floor_level ?? "—"}</td>
                        <td className="px-3 py-2 text-gray-500">{r.price ? formatPhp(r.price) : "—"}</td>
                        <td className="px-3 py-2 text-gray-500">{r.status ?? "available"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {importError && (
            <p className="text-xs text-red-600 bg-red-50 rounded-xl px-3 py-2">{importError}</p>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 pb-5 pt-3 border-t border-gray-100 flex gap-3">
          <button onClick={onClose}
            className="flex-1 py-2.5 text-sm text-gray-500 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors">
            Cancel
          </button>
          <button
            onClick={handleImport}
            disabled={rows.length === 0 || errors.length > 0 || importing}
            className="flex-1 py-2.5 text-sm font-semibold bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-40 transition-colors"
          >
            {importing ? "Importing…" : `Import ${rows.length > 0 ? rows.length + " rows" : ""}`}
          </button>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/inventory/CsvImportModal.tsx
git commit -m "feat: add CSV import modal with file picker, parse preview, and confirm"
```

---

### Task 5: ShareInventoryButton component

**Files:**
- Create: `src/components/inventory/ShareInventoryButton.tsx`

- [ ] **Step 1: Create the component**

Create `src/components/inventory/ShareInventoryButton.tsx`:

```typescript
"use client";

interface Props {
  developer:   string;
  projectName: string;
  unitType:    string | null;
  floorLevel:  string | null;
  price:       number | null; // centavos
}

function formatPhp(centavos: number) {
  const n = centavos / 100;
  if (n >= 1_000_000) return `₱${(n / 1_000_000).toFixed(1)}M`;
  return `₱${n.toLocaleString("en-PH")}`;
}

export default function ShareInventoryButton({ developer, projectName, unitType, floorLevel, price }: Props) {
  function share() {
    const parts = [
      "🏠 Unit available:",
      projectName,
      unitType ? `· ${unitType}` : null,
      floorLevel ? `· Floor ${floorLevel}` : null,
      price ? `· ${formatPhp(price)}` : null,
      `· ${developer}`,
      "— via BrokerFlow PH",
    ].filter(Boolean).join(" ");

    if (navigator.share) {
      navigator.share({ text: parts }).catch(() => {});
    } else {
      navigator.clipboard.writeText(parts).then(() => {
        // Fallback: copy to clipboard
        alert("Copied to clipboard!");
      });
    }
  }

  return (
    <button
      onClick={share}
      className="flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-blue-600 transition-colors"
      aria-label="Share this unit"
    >
      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
      </svg>
      Share
    </button>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/inventory/ShareInventoryButton.tsx
git commit -m "feat: add ShareInventoryButton using Web Share API with clipboard fallback"
```

---

### Task 6: Wire up buttons in the Inventory page

**Files:**
- Modify: `src/app/dashboard/inventory/page.tsx` (or the inventory list component)

- [ ] **Step 1: Read the current inventory page**

Read `src/app/dashboard/inventory/page.tsx` and any inventory list component it renders to understand the current layout.

- [ ] **Step 2: Add Import CSV and Mark all verified buttons**

In the page header area (wherever the "Add unit" or filter controls live), add:

```tsx
"use client";
// (add at top if not already client)

import { useState } from "react";
import CsvImportModal from "@/components/inventory/CsvImportModal";

// Inside the component:
const [showImport, setShowImport] = useState(false);
const [verifying, setVerifying]   = useState(false);

async function handleVerifyAll() {
  setVerifying(true);
  const res = await fetch("/api/inventory/verify-all", { method: "PATCH" });
  if (res.ok) {
    const { verified } = await res.json();
    alert(`Marked ${verified} units as verified today.`);
    // Re-fetch inventory if needed
  }
  setVerifying(false);
}

// In JSX header buttons:
<button onClick={() => setShowImport(true)}
  className="text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 rounded-full transition-colors">
  Import CSV
</button>
<button onClick={handleVerifyAll} disabled={verifying}
  className="text-xs font-medium text-gray-500 border border-gray-200 px-3.5 py-1.5 rounded-full hover:border-blue-400 hover:text-blue-600 transition-colors disabled:opacity-50">
  {verifying ? "Verifying…" : "Mark all verified"}
</button>

// At the bottom:
{showImport && (
  <CsvImportModal
    onClose={() => setShowImport(false)}
    onImported={(count) => {
      // Re-fetch inventory list after import
      alert(`Imported ${count} units.`);
    }}
  />
)}
```

- [ ] **Step 3: Add ShareInventoryButton to each inventory item row**

In the inventory list item component (wherever each unit is rendered), import and add:

```tsx
import ShareInventoryButton from "@/components/inventory/ShareInventoryButton";

// Inside each item row:
<ShareInventoryButton
  developer={item.developer}
  projectName={item.project_name}
  unitType={item.unit_type ?? null}
  floorLevel={item.floor_level ?? null}
  price={item.price ?? null}
/>
```

- [ ] **Step 4: Test in browser**

Open `/dashboard/inventory`. Verify:
- "Import CSV" button opens modal
- Drop a CSV file — preview table shows
- "Import X rows" button sends to API and closes
- "Mark all verified" button updates verified_at
- Each unit row shows Share button → opens native share sheet (or copies to clipboard on desktop)

- [ ] **Step 5: Commit**

```bash
git add src/app/dashboard/inventory/page.tsx
git commit -m "feat: wire Import CSV, Mark all verified, and Share buttons into inventory page"
```
