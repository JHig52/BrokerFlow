-- Payment architecture pivot: replace PayMongo with Lemon Squeezy + GCash manual bypass.
-- Adds unlock-state tracking directly on profiles so auth gating can use a single boolean.

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS subscription_id       text,
  ADD COLUMN IF NOT EXISTS subscription_status   text    NOT NULL DEFAULT 'inactive',
  ADD COLUMN IF NOT EXISTS is_unlocked           boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS payment_verified      boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS gcash_reference_number text;
