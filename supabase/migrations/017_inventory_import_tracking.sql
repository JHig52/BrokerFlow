-- Add import tracking columns to inventory
-- import_source: human-readable label for the batch (e.g. "CSV 2026-06-24")
-- imported_at: when this batch was imported (NULL = manually entered)

ALTER TABLE inventory
  ADD COLUMN IF NOT EXISTS import_source text,
  ADD COLUMN IF NOT EXISTS imported_at timestamptz;

-- Index for filtering by import batch
CREATE INDEX IF NOT EXISTS inventory_import_source_idx ON inventory (user_id, import_source)
  WHERE import_source IS NOT NULL;
