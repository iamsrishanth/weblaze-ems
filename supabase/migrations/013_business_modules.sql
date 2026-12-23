-- ============================================================================
-- Weblaze EMS v3 — Business module tables
-- Migration: 013_business_modules.sql
--
-- Backing tables for the ten modules surfaced under /modules/<slug>:
-- finance, expenses, diary, hr-payroll, tally, report-cards, concerns,
-- inventory, gate-pass (attendance already has its table).
--
-- Conventions match 001/002: uuid PKs, created_at/updated_at, RLS enabled in
-- this same file with default-deny, admin-only modules gated on is_admin(),
-- employee-facing modules scoped to the owner.
-- ============================================================================

-- Idempotent drop (reverse dependency order), so the file can be re-run.
drop table if exists public.inventory_movement cascade;
drop table if exists public.inventory_item cascade;
drop table if exists public.gate_pass cascade;
drop table if exists public.concern cascade;
drop table if exists public.report_card cascade;
drop table if exists public.tally_voucher cascade;
drop table if exists public.tally_ledger cascade;
drop table if exists public.payroll_record cascade;
drop table if exists public.diary_reminder cascade;
drop table if exists public.diary_note cascade;
drop table if exists public.expense_approval cascade;
drop table if exists public.expense_claim cascade;
drop table if exists public.finance_budget cascade;
drop table if exists public.finance_transaction cascade;
drop table if exists public.finance_account cascade;

drop type if exists public.module_record_status cascade;
drop type if exists public.finance_direction cascade;
drop type if exists public.gate_pass_type cascade;
drop type if exists public.concern_severity cascade;
drop type if exists public.inventory_movement_type cascade;

-- ============================================================================
-- ENUM TYPES
-- ============================================================================

create type public.module_record_status as enum (
  'todo', 'in_progress', 'blocked', 'submitted', 'late', 'done', 'missed'
);

create type public.finance_direction as enum ('inflow', 'outflow');

create type public.gate_pass_type as enum ('inward', 'outward');

create type public.concern_severity as enum ('low', 'medium', 'high', 'urgent');

create type public.inventory_movement_type as enum ('received', 'issued', 'adjustment');

-- ============================================================================
-- updated_at trigger (per-table, keeps updated_at honest)
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ============================================================================
-- FINANCE
-- ============================================================================

create table public.finance_account (
  id              uuid primary key default gen_random_uuid(),
  name            text not null unique,
  group_name      text not null default 'Bank',
  opening_balance numeric(14,2) not null default 0,
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table public.finance_transaction (
  id          uuid primary key default gen_random_uuid(),
  account_id  uuid not null references public.finance_account(id) on delete restrict,
  txn_date    date not null default current_date,
  reference   text not null,
  party       text not null,
  amount      numeric(14,2) not null check (amount >= 0),
  direction   public.finance_direction not null,
  status      public.module_record_status not null default 'submitted',
  notes       text,
  created_by  uuid references public.app_user(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index idx_finance_transaction_date on public.finance_transaction (txn_date desc);
create index idx_finance_transaction_account on public.finance_transaction (account_id);

create table public.finance_budget (
  id            uuid primary key default gen_random_uuid(),
  head          text not null,
  period_start  date not null,
  period_end    date not null,
  budget_amount numeric(14,2) not null default 0,
  spent_amount  numeric(14,2) not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (head, period_start)
);

-- ============================================================================
-- EXPENSES
-- ============================================================================

create table public.expense_claim (
  id          uuid primary key default gen_random_uuid(),
  claim_no    text not null unique,
  employee_id uuid not null references public.app_user(id) on delete cascade,
  category    text not null,
  amount      numeric(12,2) not null check (amount >= 0),
  claim_date  date not null default current_date,
  status      public.module_record_status not null default 'submitted',
  receipt_url text,
  notes       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index idx_expense_claim_employee on public.expense_claim (employee_id);
create index idx_expense_claim_date on public.expense_claim (claim_date desc);

create table public.expense_approval (
  id          uuid primary key default gen_random_uuid(),
  claim_id    uuid not null references public.expense_claim(id) on delete cascade,
  stage       text not null,
  approver_id uuid references public.app_user(id) on delete set null,
  status      public.module_record_status not null default 'in_progress',
  comment     text,
  decided_at  timestamptz,
  created_at  timestamptz not null default now()
);
create index idx_expense_approval_claim on public.expense_approval (claim_id);

-- ============================================================================
-- DIARY
-- ============================================================================

create table public.diary_note (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  body       text,
  owner_id   uuid not null references public.app_user(id) on delete cascade,
  shared     boolean not null default false,
  status     public.module_record_status not null default 'todo',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_diary_note_owner on public.diary_note (owner_id);

create table public.diary_reminder (
  id         uuid primary key default gen_random_uuid(),
  note_id    uuid references public.diary_note(id) on delete cascade,
  what       text not null,
  remind_at  timestamptz not null,
  status     public.module_record_status not null default 'todo',
  created_at timestamptz not null default now()
);
create index idx_diary_reminder_at on public.diary_reminder (remind_at);

-- ============================================================================
-- HR / PAYROLL
-- ============================================================================

create table public.payroll_record (
  id             uuid primary key default gen_random_uuid(),
  employee_id    uuid not null references public.app_user(id) on delete cascade,
  period_month   date not null,               -- first day of the month
  gross          numeric(14,2) not null default 0,
  deductions     numeric(14,2) not null default 0,
  net            numeric(14,2) generated always as (gross - deductions) stored,
  status         public.module_record_status not null default 'in_progress',
  processed_at   timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (employee_id, period_month)
);
create index idx_payroll_record_period on public.payroll_record (period_month desc);

-- ============================================================================
-- TALLY
-- ============================================================================

create table public.tally_ledger (
  id         uuid primary key default gen_random_uuid(),
  account    text not null unique,
  group_name text not null,
  created_at timestamptz not null default now()
);

create table public.tally_voucher (
  id           uuid primary key default gen_random_uuid(),
  voucher_no   text not null unique,
  voucher_date date not null default current_date,
  voucher_type text not null,                 -- Payment / Receipt / Journal
  ledger_id    uuid references public.tally_ledger(id) on delete set null,
  amount       numeric(14,2) not null check (amount >= 0),
  status       public.module_record_status not null default 'submitted',
  created_at   timestamptz not null default now()
);
create index idx_tally_voucher_date on public.tally_voucher (voucher_date desc);

-- ============================================================================
-- REPORT CARDS
-- ============================================================================

create table public.report_card (
  id             uuid primary key default gen_random_uuid(),
  employee_id    uuid not null references public.app_user(id) on delete cascade,
  period_month   date not null,
  tasks_done     integer not null default 0,
  attendance_pct numeric(5,2) not null default 0 check (attendance_pct between 0 and 100),
  score          numeric(5,2) not null default 0 check (score between 0 and 100),
  status         public.module_record_status not null default 'in_progress',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (employee_id, period_month)
);

-- ============================================================================
-- CONCERNS
-- ============================================================================

create table public.concern (
  id          uuid primary key default gen_random_uuid(),
  subject     text not null,
  details     text,
  raised_by   uuid not null references public.app_user(id) on delete cascade,
  severity    public.concern_severity not null default 'medium',
  status      public.module_record_status not null default 'todo',
  resolved_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index idx_concern_raised_by on public.concern (raised_by);
create index idx_concern_status on public.concern (status);

-- ============================================================================
-- GATE PASS
-- ============================================================================

create table public.gate_pass (
  id           uuid primary key default gen_random_uuid(),
  pass_no      text not null unique,
  material     text not null,
  pass_type    public.gate_pass_type not null,
  requested_by uuid not null references public.app_user(id) on delete cascade,
  approved_by  uuid references public.app_user(id) on delete set null,
  status       public.module_record_status not null default 'submitted',
  requested_at timestamptz not null default now(),
  due_at       timestamptz,
  returned_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index idx_gate_pass_requested_by on public.gate_pass (requested_by);

-- ============================================================================
-- INVENTORY
-- ============================================================================

create table public.inventory_item (
  id            uuid primary key default gen_random_uuid(),
  sku           text not null unique,
  name          text not null,
  category      text not null,
  quantity      integer not null default 0 check (quantity >= 0),
  reorder_level integer not null default 0,
  unit_price    numeric(12,2) not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.inventory_movement (
  id            uuid primary key default gen_random_uuid(),
  item_id       uuid not null references public.inventory_item(id) on delete cascade,
  movement_type public.inventory_movement_type not null,
  quantity      integer not null,             -- signed: negative = issued out
  moved_by      uuid references public.app_user(id) on delete set null,
  moved_at      timestamptz not null default now(),
  note          text
);
create index idx_inventory_movement_item on public.inventory_movement (item_id, moved_at desc);

-- ============================================================================
-- updated_at triggers
-- ============================================================================

create trigger tr_finance_account_updated      before update on public.finance_account      for each row execute function public.set_updated_at();
create trigger tr_finance_transaction_updated  before update on public.finance_transaction  for each row execute function public.set_updated_at();
create trigger tr_finance_budget_updated       before update on public.finance_budget       for each row execute function public.set_updated_at();
create trigger tr_expense_claim_updated        before update on public.expense_claim        for each row execute function public.set_updated_at();
create trigger tr_diary_note_updated           before update on public.diary_note           for each row execute function public.set_updated_at();
create trigger tr_payroll_record_updated       before update on public.payroll_record       for each row execute function public.set_updated_at();
create trigger tr_report_card_updated          before update on public.report_card          for each row execute function public.set_updated_at();
create trigger tr_concern_updated              before update on public.concern              for each row execute function public.set_updated_at();
create trigger tr_gate_pass_updated            before update on public.gate_pass            for each row execute function public.set_updated_at();
create trigger tr_inventory_item_updated       before update on public.inventory_item       for each row execute function public.set_updated_at();

-- ============================================================================
-- RLS: enable on every table, then default-deny policies
-- ============================================================================

alter table public.finance_account     enable row level security;
alter table public.finance_transaction enable row level security;
alter table public.finance_budget      enable row level security;
alter table public.expense_claim       enable row level security;
alter table public.expense_approval    enable row level security;
alter table public.diary_note          enable row level security;
alter table public.diary_reminder      enable row level security;
alter table public.payroll_record      enable row level security;
alter table public.tally_ledger        enable row level security;
alter table public.tally_voucher       enable row level security;
alter table public.report_card         enable row level security;
alter table public.concern             enable row level security;
alter table public.gate_pass           enable row level security;
alter table public.inventory_item      enable row level security;
alter table public.inventory_movement  enable row level security;

-- ---- Admin-only modules: finance, tally, payroll, report cards,
-- ---- inventory, gate pass (managed by admins / super_admins)
do $$
declare
  t text;
begin
  foreach t in array array[
    'finance_account', 'finance_transaction', 'finance_budget',
    'tally_ledger', 'tally_voucher', 'payroll_record', 'report_card',
    'inventory_item', 'inventory_movement', 'gate_pass'
  ] loop
    execute format(
      'create policy "%1$s_admin_select" on public.%1$s for select to authenticated using (public.is_admin())', t);
    execute format(
      'create policy "%1$s_admin_insert" on public.%1$s for insert to authenticated with check (public.is_admin())', t);
    execute format(
      'create policy "%1$s_admin_update" on public.%1$s for update to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format(
      'create policy "%1$s_super_admin_delete" on public.%1$s for delete to authenticated using (public.is_super_admin())', t);
  end loop;
end;
$$;

-- ---- expense_claim: own claims for employees, department admins, super admins
create policy "expense_claim_select_own_or_admin"
  on public.expense_claim for select to authenticated
  using (
    employee_id = auth.uid()
    or public.is_department_admin((select department_id from public.app_user where id = public.expense_claim.employee_id))
  );
create policy "expense_claim_insert_own"
  on public.expense_claim for insert to authenticated
  with check (employee_id = auth.uid());
create policy "expense_claim_update_own_or_admin"
  on public.expense_claim for update to authenticated
  using (
    employee_id = auth.uid()
    or public.is_department_admin((select department_id from public.app_user where id = public.expense_claim.employee_id))
  )
  with check (
    employee_id = auth.uid()
    or public.is_department_admin((select department_id from public.app_user where id = public.expense_claim.employee_id))
  );
create policy "expense_claim_super_admin_delete"
  on public.expense_claim for delete to authenticated
  using (public.is_super_admin());

-- ---- expense_approval: admins manage; the claimant can read their own
create policy "expense_approval_select_admin_or_claimant"
  on public.expense_approval for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.expense_claim c
      where c.id = public.expense_approval.claim_id and c.employee_id = auth.uid()
    )
  );
create policy "expense_approval_admin_write"
  on public.expense_approval for insert to authenticated
  with check (public.is_admin());
create policy "expense_approval_admin_update"
  on public.expense_approval for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---- diary_note: owner, shared notes, admins
create policy "diary_note_select_own_shared_admin"
  on public.diary_note for select to authenticated
  using (owner_id = auth.uid() or shared or public.is_admin());
create policy "diary_note_insert_own"
  on public.diary_note for insert to authenticated
  with check (owner_id = auth.uid());
create policy "diary_note_update_own_or_admin"
  on public.diary_note for update to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());
create policy "diary_note_delete_own_or_admin"
  on public.diary_note for delete to authenticated
  using (owner_id = auth.uid() or public.is_admin());

-- ---- diary_reminder: through the owning note
create policy "diary_reminder_select_via_note"
  on public.diary_reminder for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.diary_note n
      where n.id = public.diary_reminder.note_id
        and (n.owner_id = auth.uid() or n.shared)
    )
  );
create policy "diary_reminder_insert_via_note"
  on public.diary_reminder for insert to authenticated
  with check (
    public.is_admin()
    or exists (
      select 1 from public.diary_note n
      where n.id = public.diary_reminder.note_id and n.owner_id = auth.uid()
    )
  );
create policy "diary_reminder_update_via_note"
  on public.diary_reminder for update to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.diary_note n
      where n.id = public.diary_reminder.note_id and n.owner_id = auth.uid()
    )
  );

-- ---- concern: raiser sees own, admins see all; raiser can insert own
create policy "concern_select_own_or_admin"
  on public.concern for select to authenticated
  using (raised_by = auth.uid() or public.is_admin());
create policy "concern_insert_own"
  on public.concern for insert to authenticated
  with check (raised_by = auth.uid());
create policy "concern_update_admin"
  on public.concern for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ============================================================================
-- GRANTS (RLS still applies on top of these)
-- ============================================================================

do $$
declare
  t text;
begin
  foreach t in array array[
    'finance_account', 'finance_transaction', 'finance_budget',
    'expense_claim', 'expense_approval', 'diary_note', 'diary_reminder',
    'payroll_record', 'tally_ledger', 'tally_voucher', 'report_card',
    'concern', 'gate_pass', 'inventory_item', 'inventory_movement'
  ] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
end;
$$;
