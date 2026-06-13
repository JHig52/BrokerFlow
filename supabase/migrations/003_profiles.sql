-- Profiles table (extends auth.users)
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  phone text,
  full_name text,
  expo_push_token text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users manage own profile"
  on public.profiles for all
  using (id = auth.uid());

-- Auto-create / sync profile row whenever a user signs in or signs up via phone OTP
create or replace function public.handle_auth_user_upsert()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, phone)
  values (new.id, new.phone)
  on conflict (id) do update
    set phone      = coalesce(excluded.phone, profiles.phone),
        updated_at = now();
  return new;
end;
$$;

-- Fires on INSERT (new signup) and UPDATE (phone number confirmed/changed)
create or replace trigger sync_profile_on_auth_user
  after insert or update on auth.users
  for each row execute procedure public.handle_auth_user_upsert();
