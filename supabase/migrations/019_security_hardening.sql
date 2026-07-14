-- 019_security_hardening.sql
-- Closes three access-control holes found in the security audit:
--   1. Clients could self-grant paid access by writing billing columns on
--      profiles directly through the public anon key.
--   2. Any authenticated user could read every team's secret invite token.
--   3. Inventory imports could collide across tenants under the service role.

-- ── 1. Lock billing columns on profiles to the service role ──────────────────
-- profiles RLS lets the owner update their own row (needed for name/phone), but
-- that also exposed is_unlocked / payment_verified / subscription_status to the
-- browser. Column-level GRANTs are bypassed by a table-level UPDATE grant, so we
-- guard the sensitive columns with a trigger instead. Only requests carrying the
-- service_role JWT (webhooks, admin routes, server billing logic) may change them.
create or replace function public.guard_profile_billing_columns()
returns trigger
language plpgsql
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and (
          new.is_unlocked            is distinct from old.is_unlocked
       or new.payment_verified       is distinct from old.payment_verified
       or new.subscription_status    is distinct from old.subscription_status
       or new.subscription_id        is distinct from old.subscription_id
       or new.gcash_reference_number is distinct from old.gcash_reference_number
       or new.beta_expires_at        is distinct from old.beta_expires_at
     ) then
    raise exception 'Billing columns on profiles are read-only for non-service roles';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_billing_columns on public.profiles;
create trigger protect_billing_columns
  before update on public.profiles
  for each row execute function public.guard_profile_billing_columns();

-- ── 2. Stop leaking every team invite token ──────────────────────────────────
-- Invite tokens are secret capability links. The join flow validates them
-- server-side with the service role, so no client needs to read the table by
-- token. The owner keeps read/write on their own invite via "owner manages invite".
drop policy if exists "authenticated token read" on public.team_invites;

-- ── 3. Make inventory upsert tenant-safe ─────────────────────────────────────
-- The import route upserts on (developer, project_name, unit_type, floor_level)
-- with the service-role client (RLS bypassed). Without user_id in the conflict
-- target, one agent's import could overwrite another agent's row. Scope the
-- dedup key per user. NULLS NOT DISTINCT (PG15+) so null unit_type/floor_level
-- still dedup within a single agent's catalog.
--
-- The old fallback insert path could have created duplicate rows, which would
-- make the unique index fail to build. Collapse any existing duplicates first,
-- keeping the most recently updated row per (user, developer, project, type, floor).
delete from public.inventory a
using public.inventory b
where a.user_id       is not distinct from b.user_id
  and a.developer     is not distinct from b.developer
  and a.project_name  is not distinct from b.project_name
  and a.unit_type     is not distinct from b.unit_type
  and a.floor_level   is not distinct from b.floor_level
  and (
        coalesce(a.last_updated, 'epoch'::timestamptz) < coalesce(b.last_updated, 'epoch'::timestamptz)
        or (coalesce(a.last_updated, 'epoch'::timestamptz) = coalesce(b.last_updated, 'epoch'::timestamptz)
            and a.ctid < b.ctid)
      );

create unique index if not exists inventory_owner_dedup_idx
  on public.inventory (user_id, developer, project_name, unit_type, floor_level)
  nulls not distinct;
