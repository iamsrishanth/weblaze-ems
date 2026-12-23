-- ============================================================================
-- Weblaze EMS v3 — Module write support
-- Migration: 016_module_write_support.sql
--
-- 1. Human-readable references (GP-, EXP-, VCH-) come from sequences with a
--    column default instead of a client-side max+1, which races and, under
--    RLS, can't even see other users' rows (so it would collide).
-- 2. Gate passes are raised by employees: allow reading and creating your own,
--    while admins keep full access from 013.
-- ============================================================================

-- ---- Reference sequences ----------------------------------------------------
create sequence if not exists public.gate_pass_no_seq start 2000;
create sequence if not exists public.expense_claim_no_seq start 400;
create sequence if not exists public.tally_voucher_no_seq start 900;

alter table public.gate_pass
  alter column pass_no set default ('GP-' || nextval('public.gate_pass_no_seq')::text);

alter table public.expense_claim
  alter column claim_no set default ('EXP-' || nextval('public.expense_claim_no_seq')::text);

alter table public.tally_voucher
  alter column voucher_no set default ('VCH-' || nextval('public.tally_voucher_no_seq')::text);

grant usage, select on sequence public.gate_pass_no_seq to authenticated;
grant usage, select on sequence public.expense_claim_no_seq to authenticated;
grant usage, select on sequence public.tally_voucher_no_seq to authenticated;

-- ---- Gate pass: employees may raise and follow their own --------------------
create policy "gate_pass_select_own"
  on public.gate_pass for select to authenticated
  using (requested_by = auth.uid());

create policy "gate_pass_insert_own"
  on public.gate_pass for insert to authenticated
  with check (requested_by = auth.uid());
