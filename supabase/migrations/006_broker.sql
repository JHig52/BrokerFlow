-- Phase 7: Broker team features
-- broker_invites: tokens agents share with their broker
-- broker_agent_links: persistent broker ↔ agent relationships (created when broker claims an invite)

-- ─── broker_invites ───────────────────────────────────────────────────────────

create table if not exists public.broker_invites (
  id               uuid        primary key default gen_random_uuid(),
  agent_user_id    uuid        not null references public.profiles(id) on delete cascade,
  token            text        not null unique default encode(gen_random_bytes(32), 'hex'),
  expires_at       timestamptz not null default (now() + interval '30 days'),
  claimed_by       uuid        references public.profiles(id),
  claimed_at       timestamptz,
  revoked          boolean     not null default false,
  created_at       timestamptz not null default now()
);

create index if not exists broker_invites_token_idx      on public.broker_invites (token);
create index if not exists broker_invites_agent_idx      on public.broker_invites (agent_user_id);
create index if not exists broker_invites_claimed_by_idx on public.broker_invites (claimed_by);

alter table public.broker_invites enable row level security;

-- Agents manage their own invites
create policy "agent manage own invites"
  on public.broker_invites for all
  using  (agent_user_id = auth.uid())
  with check (agent_user_id = auth.uid());

-- Anyone authenticated can read by token (server validates expiry)
create policy "authenticated token read"
  on public.broker_invites for select
  to authenticated
  using (true);


-- ─── broker_agent_links ───────────────────────────────────────────────────────

create table if not exists public.broker_agent_links (
  id              uuid        primary key default gen_random_uuid(),
  broker_user_id  uuid        not null references public.profiles(id) on delete cascade,
  agent_user_id   uuid        not null references public.profiles(id) on delete cascade,
  created_at      timestamptz not null default now(),
  unique (broker_user_id, agent_user_id)
);

create index if not exists broker_links_broker_idx on public.broker_agent_links (broker_user_id);
create index if not exists broker_links_agent_idx  on public.broker_agent_links (agent_user_id);

alter table public.broker_agent_links enable row level security;

-- Broker can see and manage their own links
create policy "broker manages own links"
  on public.broker_agent_links for all
  using  (broker_user_id = auth.uid())
  with check (broker_user_id = auth.uid());

-- Agents can see who has linked to them
create policy "agent sees own links"
  on public.broker_agent_links for select
  using (agent_user_id = auth.uid());
