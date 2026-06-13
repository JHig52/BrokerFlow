-- 008: QoL Improvements
-- Property types, soft-delete, archive, and property-type-specific fields.

alter table public.deals
  -- Property classification
  add column if not exists property_type      text        not null default 'condo',
  -- Soft delete + archive (separate lifecycles)
  add column if not exists deleted_at         timestamptz,
  add column if not exists archived_at        timestamptz,
  -- Shared area fields
  add column if not exists lot_area_sqm       numeric,
  add column if not exists floor_area_sqm     numeric,
  -- Condo-specific
  add column if not exists tower_name         text,
  add column if not exists parking_included   boolean     not null default false,
  -- House & Lot
  add column if not exists bedrooms           integer,
  add column if not exists bathrooms          integer,
  add column if not exists storeys            integer,
  -- Lot Only
  add column if not exists price_per_sqm      bigint,          -- centavos per sqm
  add column if not exists lot_classification text,            -- residential | commercial | industrial
  add column if not exists corner_lot         boolean     not null default false,
  add column if not exists tct_cct            text,
  add column if not exists block_no           text;

-- Partial index: fast queries for active (non-deleted, non-archived) deals
create index if not exists deals_active_idx
  on public.deals (user_id, updated_at desc)
  where deleted_at is null and archived_at is null;

-- Index for archived deal view
create index if not exists deals_archived_idx
  on public.deals (user_id, archived_at desc)
  where archived_at is not null and deleted_at is null;
