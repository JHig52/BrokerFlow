-- Phase 4: Follow-up tracking on deals
alter table public.deals
  add column if not exists last_stage_change timestamptz not null default now(),
  add column if not exists snoozed_until     timestamptz;

-- Set last_stage_change = updated_at for existing rows (best approximation)
update public.deals set last_stage_change = updated_at where last_stage_change = created_at;

create index if not exists deals_followup_idx
  on public.deals (user_id, last_stage_change, stage)
  where stage <> 'turned_over';

-- Phase 5: Developer inventory feed
create table if not exists public.inventory (
  id           uuid        primary key default gen_random_uuid(),
  added_by     uuid        references auth.users(id) on delete set null,
  developer    text        not null,
  project_name text        not null,
  unit_type    text,       -- Studio | 1BR | 2BR | 3BR | Penthouse | Commercial | Parking
  floor_level  text,
  price        bigint,     -- centavos
  status       text        not null default 'available', -- available | reserved | sold
  notes        text,
  source       text        not null default 'manual',    -- manual | imported
  last_updated timestamptz not null default now(),
  created_at   timestamptz not null default now()
);

alter table public.inventory enable row level security;

-- All authenticated users can read shared inventory
create policy "Authenticated read inventory"
  on public.inventory for select
  using (auth.uid() is not null);

-- Authenticated users can add inventory items
create policy "Authenticated insert inventory"
  on public.inventory for insert
  with check (auth.uid() is not null);

-- Users can update/delete their own entries
create policy "Owner update inventory"
  on public.inventory for update
  using (added_by = auth.uid() or auth.role() = 'service_role');

create policy "Owner delete inventory"
  on public.inventory for delete
  using (added_by = auth.uid() or auth.role() = 'service_role');

-- Service role bypasses all policies (for webhook/edge fn imports)
create policy "Service role inventory"
  on public.inventory for all
  using (auth.role() = 'service_role');

create index if not exists inventory_search_idx  on public.inventory (developer, status, last_updated desc);
create index if not exists inventory_updated_idx on public.inventory (last_updated desc);
