-- Beta launch: invite link with capped free-access slots

create table if not exists public.beta_codes (
  id               uuid primary key default gen_random_uuid(),
  code             text unique not null,
  max_redemptions  int  not null default 10,
  redeemed_count   int  not null default 0,
  active           boolean not null default true,
  created_at       timestamptz not null default now()
);

-- RLS: nobody reads this from the client — admin client only
alter table public.beta_codes enable row level security;

create table if not exists public.beta_redemptions (
  id           uuid primary key default gen_random_uuid(),
  code_id      uuid not null references public.beta_codes(id),
  user_id      uuid not null references auth.users(id) on delete cascade,
  redeemed_at  timestamptz not null default now(),
  expires_at   timestamptz not null,
  unique(user_id)  -- one redemption per agent
);

alter table public.beta_redemptions enable row level security;

-- Add expiry tracking to profiles (nullable — null means paid user, not beta)
alter table public.profiles
  add column if not exists beta_expires_at timestamptz;

-- Seed the single beta campaign
insert into public.beta_codes (code, max_redemptions, active)
values ('beta', 10, true)
on conflict (code) do nothing;
