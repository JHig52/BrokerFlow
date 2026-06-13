-- Extend deals table with full contact + unit info
alter table public.deals
  add column if not exists buyer_phone      text,
  add column if not exists buyer_alt_phone  text,
  add column if not exists buyer_email      text,
  add column if not exists buyer_address    text,
  add column if not exists buyer_occupation text,
  add column if not exists unit_no          text,
  add column if not exists reservation_fee  bigint,
  add column if not exists checked_docs     text[] not null default '{}';

-- Activity log per deal
create table if not exists public.deal_activity (
  id         uuid        primary key default gen_random_uuid(),
  deal_id    uuid        not null references public.deals(id) on delete cascade,
  user_id    uuid        not null,
  type       text        not null, -- note | stage_change | doc_received | call | site_visit | payment
  text       text        not null,
  by_name    text,
  created_at timestamptz not null default now()
);

alter table public.deal_activity enable row level security;

create policy "Users manage own deal activity"
  on public.deal_activity for all
  using (user_id = auth.uid());

create index on public.deal_activity (deal_id, created_at desc);
