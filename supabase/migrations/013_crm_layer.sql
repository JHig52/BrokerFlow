-- 013: Phase 9 — CRM Layer
-- Contacts (buyer profiles), Interactions (comm log), Deal Documents (per-item status)

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. Contacts — buyer profiles independent of any single deal
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.contacts (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        not null references auth.users(id) on delete cascade,
  full_name   text        not null,
  phone       text,
  alt_phone   text,
  email       text,
  occupation  text,
  address     text,
  notes       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.contacts enable row level security;

create policy "Users manage own contacts"
  on public.contacts for all
  using (auth.uid() = user_id);

create index if not exists contacts_user_idx  on public.contacts (user_id);
create index if not exists contacts_phone_idx on public.contacts (user_id, phone) where phone is not null;
create index if not exists contacts_name_idx  on public.contacts (user_id, full_name);

-- FK from deals to contacts (nullable — all existing deals still work)
alter table public.deals
  add column if not exists contact_id uuid references public.contacts(id) on delete set null;

create index if not exists deals_contact_idx
  on public.deals (contact_id) where contact_id is not null;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. Interactions — structured communication log per deal
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.interactions (
  id               uuid        primary key default gen_random_uuid(),
  deal_id          uuid        not null references public.deals(id)    on delete cascade,
  user_id          uuid        not null references auth.users(id)      on delete cascade,
  type             text        not null default 'note',
  -- call | message | site_visit | email | meeting | note
  summary          text,
  next_action      text,
  next_action_date date,
  created_at       timestamptz not null default now()
);

alter table public.interactions enable row level security;

create policy "Users manage own interactions"
  on public.interactions for all
  using (auth.uid() = user_id);

create index if not exists interactions_deal_idx        on public.interactions (deal_id, created_at desc);
create index if not exists interactions_next_action_idx on public.interactions (user_id, next_action_date)
  where next_action_date is not null;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. Deal documents — per-item status tracker (replaces checked_docs text[])
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.deal_documents (
  id           uuid        primary key default gen_random_uuid(),
  deal_id      uuid        not null references public.deals(id) on delete cascade,
  doc_key      text        not null,
  label        text        not null,
  status       text        not null default 'not_requested',
  -- not_requested | requested | received | rejected | expired
  requested_at timestamptz,
  received_at  timestamptz,
  expires_at   date,
  notes        text,
  updated_at   timestamptz not null default now(),
  unique (deal_id, doc_key)
);

alter table public.deal_documents enable row level security;

-- RLS: user must own the deal
create policy "Users manage own deal documents"
  on public.deal_documents for all
  using (
    exists (
      select 1 from public.deals d
      where d.id = deal_id and d.user_id = auth.uid()
    )
  );

create index if not exists deal_documents_deal_idx on public.deal_documents (deal_id);
