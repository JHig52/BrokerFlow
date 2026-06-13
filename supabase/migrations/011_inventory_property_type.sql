-- 011: Property type + extended fields on inventory

alter table public.inventory
  add column if not exists property_type    text    not null default 'condo',

  -- Condo-specific
  add column if not exists tower            text,
  add column if not exists unit_area_sqm    numeric,
  add column if not exists price_per_sqm    numeric,   -- PHP per sqm
  add column if not exists turnover_quarter text,      -- Q1 | Q2 | Q3 | Q4
  add column if not exists turnover_year    int,
  add column if not exists parking_slots    text,      -- none | 1 | 2
  add column if not exists view             text,      -- city | amenity | garden | bay
  add column if not exists balcony          boolean    not null default false,

  -- Lot / House & Lot / Commercial Lot
  add column if not exists lot_area_sqm     numeric,
  add column if not exists road_frontage    numeric,
  add column if not exists corner_lot       boolean    not null default false,

  -- House & Lot
  add column if not exists floor_area_sqm   numeric,
  add column if not exists bedrooms         int,
  add column if not exists bathrooms        int,
  add column if not exists storeys          text,      -- 1 | 2 | 3+

  -- Commercial Building
  add column if not exists total_floor_area numeric,
  add column if not exists num_floors       int,
  add column if not exists usage            text;      -- office | retail | mixed_use | warehouse
