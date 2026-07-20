-- 023_broker_invites_rls_fix.sql
-- Closes the same access-control hole 019 fixed on team_invites, but missed on
-- broker_invites: "authenticated token read" (using (true)) let any signed-in
-- user select every row, exposing every agent's invite token + agent_user_id.
-- The claim flow validates tokens server-side with the service role, so no
-- client needs to read this table by token. The owner keeps read/write on
-- their own invites via "agent manage own invites".
drop policy if exists "authenticated token read" on public.broker_invites;
