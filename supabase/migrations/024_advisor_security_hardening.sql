-- 024_advisor_security_hardening.sql
-- Clears findings from get_advisors(type: "security") run on 2026-07-29.

-- P0: handle_auth_user_upsert() and rls_auto_enable() are trigger/event-trigger
-- functions (RETURNS trigger / RETURNS event_trigger) meant to run only via
-- their triggers, which invoke them regardless of EXECUTE grants. They were
-- still directly EXECUTE-granted to anon/authenticated, exposing them at
-- /rest/v1/rpc/<fn> as SECURITY DEFINER endpoints. Revoke the unnecessary grant.
revoke execute on function public.handle_auth_user_upsert() from anon, authenticated;
revoke execute on function public.rls_auto_enable() from anon, authenticated;

-- P1: guard_profile_billing_columns() had no explicit search_path. It's
-- SECURITY INVOKER and only references schema-qualified auth.role(), so this
-- is defense-in-depth rather than an active hijack path, but the fix is free.
alter function public.guard_profile_billing_columns() set search_path = '';

-- P1: inventory-photos is a public bucket (served by the public object-fetch
-- path, which bypasses this policy), so the SELECT policy below only ever
-- served to authorize storage.objects listing, letting anyone enumerate every
-- uploaded photo. Direct fetch-by-known-URL keeps working without it.
drop policy if exists "Public read for inventory photos" on storage.objects;
