-- Phase 7: Payment hardening
-- 1) webhook_events — idempotency ledger so replayed PayMongo events are processed once.
-- 2) deal_charges  — tracks per-deal (₱199) payment links so webhooks can match them
--                    and so re-dragging a deal doesn't mint duplicate links.

create table if not exists public.webhook_events (
  id           text primary key,            -- PayMongo event id (evt_...)
  type         text not null,
  received_at  timestamptz not null default now()
);

alter table public.webhook_events enable row level security;
-- No user-facing policies: service role only.

create table if not exists public.deal_charges (
  id               uuid primary key default gen_random_uuid(),
  deal_id          uuid not null references public.deals(id) on delete cascade,
  user_id          uuid not null references auth.users(id) on delete cascade,
  reference_number text not null unique,
  paymongo_link_id text,
  checkout_url     text,
  amount           integer not null,        -- centavos
  status           text not null default 'pending', -- pending | paid | failed
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

alter table public.deal_charges enable row level security;

create policy "Users read own deal charges"
  on public.deal_charges for select
  using (auth.uid() = user_id);

create index if not exists deal_charges_deal_idx on public.deal_charges (deal_id, status);
create index if not exists deal_charges_ref_idx  on public.deal_charges (reference_number);
