-- 021_projects_lot_categories.sql
-- Per-project lot categories with computed (not stored) availability.

create table public.projects (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        not null references public.profiles(id) on delete cascade,
  developer   text        not null,
  name        text        not null,
  location    text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.projects enable row level security;

create policy "owner full access"
  on public.projects for all
  using  (user_id = auth.uid())
  with check (user_id = auth.uid());

create index projects_user_idx on public.projects (user_id);

create table public.lot_categories (
  id             uuid        primary key default gen_random_uuid(),
  project_id     uuid        not null references public.projects(id) on delete cascade,
  label          text        not null,
  property_type  text        not null default 'condo',
  unit_type      text,
  lot_area_sqm   numeric,
  price_per_sqm  numeric,
  base_price     bigint,
  total_count    int         not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

alter table public.lot_categories enable row level security;

-- RLS is scoped through the parent project's ownership — lot_categories has
-- no user_id column of its own, so policies join to projects.
create policy "owner full access"
  on public.lot_categories for all
  using (
    exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid())
  )
  with check (
    exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid())
  );

create index lot_categories_project_idx on public.lot_categories (project_id);

alter table public.deals
  add column lot_category_id uuid references public.lot_categories(id) on delete set null;

create index deals_lot_category_idx on public.deals (lot_category_id) where lot_category_id is not null;
