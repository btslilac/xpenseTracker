-- =============================================================================
-- XpenseTracker — Loan Rollover History (Preserving Original Contractual Due Date)
-- =============================================================================

alter table if exists public.loan_agreements
  add column if not exists rollover_history jsonb not null default '[]'::jsonb;

-- =============================================================================
-- ROLLBACK SCRIPT (if needed):
-- alter table if exists public.loan_agreements
--   drop column if exists rollover_history;
-- =============================================================================
