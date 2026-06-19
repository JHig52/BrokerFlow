-- 015_inventory_privacy_teams.sql
-- Makes inventory private per agent and adds team invite infrastructure.

-- ── 1. Clear existing inventory (fresh start) ────────────────────────────────
delete from public.inventory;

-- ── 2. Add ownership + team visibility to inventory ──────────────────────────
alter table public.inventory
  add column if not exists user_id      uuid references public.profiles(id) on delete cascade,
  add column if not exists team_visible boolean not null default false;

alter table public.inventory alter column user_id set not null;

create index if not exists inventory_user_id_idx        on public.inventory (user_id);
create index if not exists inventory_team_visible_idx   on public.inventory (user_id, team_visible);

-- ── 3. Drop old shared-read RLS policies ─────────────────────────────────────
drop policy if exists "Authenticated read inventory"   on public.inventory;
drop policy if exists "authenticated read inventory"   on public.inventory;
drop policy if exists "Authenticated users can read inventory" on public.inventory;

-- ── 4. New RLS policies ───────────────────────────────────────────────────────

-- Full access to own rows
create policy "owner full access"
  on public.inventory for all
  using  (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Read team-visible rows from agents in the same team
create policy "team member read shared"
  on public.inventory for select
  using (
    team_visible = true
    and (
      -- caller is the Team Owner of the listing's owner
      exists (
        select 1 from public.broker_agent_links
        where broker_user_id = auth.uid()
          and agent_user_id  = inventory.user_id
      )
      or
      -- caller is a member under the same Team Owner as the listing's owner
      exists (
        select 1 from public.broker_agent_links l1
        join   public.broker_agent_links l2
          on   l1.broker_user_id = l2.broker_user_id
        where l1.agent_user_id = auth.uid()
          and l2.agent_user_id = inventory.user_id
      )
    )
  );

-- ── 5. team_invites table ─────────────────────────────────────────────────────
create table if not exists public.team_invites (
  id             uuid        primary key default gen_random_uuid(),
  owner_user_id  uuid        not null references public.profiles(id) on delete cascade,
  token          text        not null unique default encode(gen_random_bytes(32), 'hex'),
  expires_at     timestamptz not null default (now() + interval '30 days'),
  created_at     timestamptz not null default now(),
  unique (owner_user_id)
);

create index if not exists team_invites_token_idx on public.team_invites (token);
create index if not exists team_invites_owner_idx on public.team_invites (owner_user_id);

alter table public.team_invites enable row level security;

create policy "owner manages invite"
  on public.team_invites for all
  using  (owner_user_id = auth.uid())
  with check (owner_user_id = auth.uid());

create policy "authenticated token read"
  on public.team_invites for select
  to authenticated
  using (true);
