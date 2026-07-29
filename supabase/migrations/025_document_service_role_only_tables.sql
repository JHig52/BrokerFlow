-- 025_document_service_role_only_tables.sql
-- RLS is enabled with zero policies on these tables, which fails closed
-- (only the service role can touch them). This is intentional: all reads/
-- writes go through server routes using the admin/service-role client
-- (see src/lib/audit.ts, src/app/api/beta/redeem/route.ts) — no client
-- code ever queries these with a user session. Documented so the flagged
-- get_advisors finding isn't mistaken for an oversight.
comment on table public.audit_events is
  'Service-role only by design: written via logAuditEvent() using the admin client. No RLS policies is intentional (fail-closed), not an oversight.';
comment on table public.beta_codes is
  'Service-role only by design: read/written exclusively in src/app/api/beta/redeem/route.ts via the admin client. No RLS policies is intentional (fail-closed), not an oversight.';
comment on table public.beta_redemptions is
  'Service-role only by design: read/written exclusively in src/app/api/beta/redeem/route.ts via the admin client. No RLS policies is intentional (fail-closed), not an oversight.';
