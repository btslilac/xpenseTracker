-- =============================================================================
-- XpenseTracker — Lending Rollover, Renewal, Policy Versioning & Penalty Audit
-- =============================================================================

-- 1. Extend lending_profiles with default grace period & rollover/renewal policy
alter table if exists public.lending_profiles
  add column if not exists default_grace_period_days integer not null default 0 check (default_grace_period_days >= 0),
  add column if not exists rollover_enabled          boolean not null default false,
  add column if not exists renewal_enabled           boolean not null default false,
  add column if not exists policy_version            integer not null default 1 check (policy_version >= 1);

-- 2. Extend loan_agreements with immutable original due date, policy snapshot,
--    version tracking, renewal history, and penalty audit log
alter table if exists public.loan_agreements
  add column if not exists original_due_date          timestamptz,
  add column if not exists rollover_enabled           boolean not null default false,
  add column if not exists renewal_enabled            boolean not null default false,
  add column if not exists policy_version             integer not null default 1 check (policy_version >= 1),
  add column if not exists agreement_version          integer not null default 1 check (agreement_version >= 1),
  add column if not exists renewal_history            jsonb not null default '[]'::jsonb,
  add column if not exists penalty_audit_log          jsonb not null default '[]'::jsonb,
  add column if not exists penalty_dismissed_at       timestamptz,
  add column if not exists penalty_dismissed_amount   numeric check (penalty_dismissed_amount is null or penalty_dismissed_amount >= 0);

-- Backfill original_due_date from existing due_date without altering due_date
update public.loan_agreements
set original_due_date = due_date
where original_due_date is null and due_date is not null;

-- =============================================================================
-- ROLLBACK SCRIPT (if needed):
-- alter table if exists public.loan_agreements
--   drop column if exists penalty_dismissed_amount,
--   drop column if exists penalty_dismissed_at,
--   drop column if exists penalty_audit_log,
--   drop column if exists renewal_history,
--   drop column if exists agreement_version,
--   drop column if exists policy_version,
--   drop column if exists renewal_enabled,
--   drop column if exists rollover_enabled,
--   drop column if exists original_due_date;
-- alter table if exists public.lending_profiles
--   drop column if exists policy_version,
--   drop column if exists renewal_enabled,
--   drop column if exists rollover_enabled,
--   drop column if exists default_grace_period_days;
-- =============================================================================
