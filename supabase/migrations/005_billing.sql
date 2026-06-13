-- Phase 6: Billing management additions

-- resume_at: timestamp when a paused subscription was last resumed (audit trail)
alter table public.subscriptions
  add column if not exists resume_at timestamptz;

-- Ensure current_period_end has an index — used heavily in the gate check
create index if not exists subscriptions_period_end_idx
  on public.subscriptions (user_id, status, current_period_end);
