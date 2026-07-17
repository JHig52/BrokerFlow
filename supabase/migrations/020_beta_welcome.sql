-- Tracks whether a user has seen the one-time free-beta welcome screen
alter table public.profiles
  add column if not exists beta_welcome_seen boolean not null default false;
