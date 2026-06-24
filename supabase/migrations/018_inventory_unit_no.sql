-- Add unit_no column to inventory table
alter table public.inventory
  add column if not exists unit_no text;
