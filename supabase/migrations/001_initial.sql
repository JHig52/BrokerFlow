-- BrokerFlow initial schema

-- Subscriptions table (tracks payment state per user)
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id text not null,
  status text not null default 'pending', -- pending | active | paused | cancelled | failed
  paymongo_link_id text,
  reference_number text unique,
  amount integer not null, -- centavos
  activated_at timestamptz,
  paused_at timestamptz,
  paused_months_used integer not null default 0,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- RLS: users can only read their own subscription
alter table public.subscriptions enable row level security;

create policy "Users read own subscription"
  on public.subscriptions for select
  using (auth.uid() = user_id);

-- Service role can do everything (used by webhook handler)
create policy "Service role full access"
  on public.subscriptions for all
  using (auth.role() = 'service_role');

-- Index for webhook lookups by reference number
create index on public.subscriptions (reference_number);
create index on public.subscriptions (user_id);

-- Deals table (stub — pipeline board will expand this)
create table if not exists public.deals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  buyer_name text not null,
  developer text,
  project text,
  unit_type text,
  floor_level text,
  unit_price bigint, -- centavos
  stage text not null default 'new_lead',
  -- Stages: new_lead | site_visit_scheduled | site_visit_done |
  --         reservation_fee_paid | cts_signed | loan_financing | rfo | turned_over
  financing_type text, -- bank_loan | in_house | pagibig
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.deals enable row level security;

create policy "Users manage own deals"
  on public.deals for all
  using (auth.uid() = user_id);

create index on public.deals (user_id, stage);
