-- 026_security_fixes.sql
--
-- Reversible security fixes only. The inventory_legacy DROP that the plan
-- bundled here has been split into 027 — see the note at the bottom.
--
-- Every claim below was verified against the live schema on 2026-07-30 rather
-- than taken from the audit's description.
--
-- Apply with `supabase db push` — NOT the MCP apply_migration tool, which
-- stamps its own timestamp version and is what caused the 023-025 drift.


-- ─────────────────────────────────────────────────────────────────────────────
-- 1. Finish the revoke that migration 024 started.
--
-- 024 revoked EXECUTE from anon and authenticated, and that worked — those
-- grants are gone. But both functions still carry the default grant to PUBLIC,
-- which anon and authenticated inherit through, so has_function_privilege()
-- still returns true and the advisor still fires. Verified ACL on both:
--     {=X/postgres, postgres=X/postgres, service_role=X/postgres}
--      ^^^^^^^^^^^ this is the PUBLIC grant
--
-- No behaviour change: both RETURN trigger / event_trigger, and triggers
-- invoke their functions regardless of EXECUTE grants. PostgREST also refuses
-- to expose trigger-returning functions as RPC, so there is no reachable
-- exploit — this silences a true-but-unexploitable finding.
--
-- Reverse with: grant execute on function public.<fn>() to public;
revoke execute on function public.handle_auth_user_upsert() from public;
revoke execute on function public.rls_auto_enable() from public;

-- Not in the original plan. Surfaced by the query that verified the above:
-- guard_profile_billing_columns() still carries EXECUTE for PUBLIC, anon AND
-- authenticated — 024 never touched it. It is SECURITY INVOKER and returns
-- trigger, so it is even less reachable than the two above, but the grants are
-- equally pointless and the fix is equally free.
--
-- Reverse with: grant execute on function public.guard_profile_billing_columns()
--               to public, anon, authenticated;
revoke execute on function public.guard_profile_billing_columns() from public, anon, authenticated;


-- ─────────────────────────────────────────────────────────────────────────────
-- 2. Close the storage upload hole.
--
-- Verified live: INSERT checks only the bucket, while the DELETE policy beside
-- it correctly checks folder ownership.
--   INSERT with_check: (bucket_id = 'inventory-photos')
--   DELETE using:      (bucket_id = 'inventory-photos'
--                       AND (storage.foldername(name))[1] = auth.uid()::text)
--
-- So any authenticated user can currently write into any other user's folder.
-- Uploads are pathed "<user_id>/<filename>", so the guard below matches how the
-- app already writes — an agent uploading to their own folder is unaffected.
--
-- auth.uid() is wrapped in a SELECT so it is evaluated once rather than
-- per-row (the same fix Phase 6 applies to the other 20 policies).
--
-- Deliberately NOT restoring the public SELECT policy 024 dropped: the bucket
-- is public, so fetch-by-URL is served by the public object path and bypasses
-- policies entirely. That policy's only real effect was authorising *listing* —
-- letting anyone enumerate every photo ever uploaded.
--
-- Reverse with: drop this policy, re-create with only the bucket_id check.
drop policy if exists "Authenticated users can upload inventory photos" on storage.objects;

create policy "Authenticated users can upload inventory photos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'inventory-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );


-- ─────────────────────────────────────────────────────────────────────────────
-- Why inventory_legacy is not dropped here
--
-- The plan batched the DROP into this file. Splitting it into 027 instead:
-- everything above is a grant or policy change that can be undone with a
-- one-line statement, whereas DROP TABLE on a Free-tier project with no PITR
-- is recoverable only from a hand-taken archive. Bundling reversible and
-- irreversible work in one migration means you cannot approve one without the
-- other, and cannot roll back one without the other.
--
-- See 027_drop_inventory_legacy.sql.
