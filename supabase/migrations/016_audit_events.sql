-- Audit log for payment and access state changes.
-- Gives a paper trail when users dispute charges or claim they didn't get access.

create table if not exists audit_events (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        references auth.users(id) on delete set null,
  event_type  text        not null,
  payload     jsonb,
  ip          text,
  created_at  timestamptz not null default now()
);

create index audit_events_user_idx  on audit_events(user_id, created_at desc);
create index audit_events_type_idx  on audit_events(event_type, created_at desc);

-- Only the service role can write audit events; no user can tamper with them.
alter table audit_events enable row level security;

-- No SELECT policy for anon/authenticated — audit log is admin-only.
-- Service role bypasses RLS automatically.
