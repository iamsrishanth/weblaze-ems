-- ============================================================================
-- Weblaze EMS v3 — Demo data for the business modules
-- Migration: 014_business_modules_seed.sql
--
-- Representative (fictional) rows so each module screen has content.
-- Idempotent: fixed natural keys + ON CONFLICT DO NOTHING.
-- References real app_user / department rows by lookup, never hardcoded ids.
-- ============================================================================

-- ---- Finance ----------------------------------------------------------------
insert into public.finance_account (name, group_name, opening_balance) values
  ('HDFC Current A/c', 'Bank', 1240000),
  ('ICICI Savings A/c', 'Bank', 480000),
  ('Cash on hand', 'Cash', 122500)
on conflict (name) do nothing;

insert into public.finance_transaction (account_id, txn_date, reference, party, amount, direction, status)
select a.id, v.txn_date::date, v.reference, v.party, v.amount, v.direction::public.finance_direction, v.status::public.module_record_status
from (values
  ('HDFC Current A/c', current_date - 2, 'FIN-2041', 'Apex Traders',          125000::numeric, 'inflow',  'submitted'),
  ('HDFC Current A/c', current_date - 3, 'FIN-2040', 'Sunrise Logistics',      48500::numeric, 'outflow', 'submitted'),
  ('HDFC Current A/c', current_date - 4, 'FIN-2039', 'Office Rent',            85000::numeric, 'outflow', 'submitted'),
  ('ICICI Savings A/c', current_date - 5, 'FIN-2038', 'Metro Supplies',         19200::numeric, 'outflow', 'late'),
  ('ICICI Savings A/c', current_date - 6, 'FIN-2037', 'Client retainer',       300000::numeric, 'inflow',  'submitted')
) as v(account, txn_date, reference, party, amount, direction, status)
join public.finance_account a on a.name = v.account
on conflict do nothing;

insert into public.finance_budget (head, period_start, period_end, budget_amount, spent_amount) values
  ('Operations', date_trunc('month', current_date)::date, (date_trunc('month', current_date) + interval '1 month - 1 day')::date, 400000, 290000),
  ('Marketing',  date_trunc('month', current_date)::date, (date_trunc('month', current_date) + interval '1 month - 1 day')::date, 250000, 235000),
  ('Payroll',    date_trunc('month', current_date)::date, (date_trunc('month', current_date) + interval '1 month - 1 day')::date, 600000, 380000),
  ('Equipment',  date_trunc('month', current_date)::date, (date_trunc('month', current_date) + interval '1 month - 1 day')::date, 150000, 162000)
on conflict (head, period_start) do nothing;

-- ---- Expenses ---------------------------------------------------------------
insert into public.expense_claim (claim_no, employee_id, category, amount, claim_date, status)
select v.claim_no, u.id, v.category, v.amount, current_date - v.days_ago, v.status::public.module_record_status
from (values
  ('EXP-311', 'pasulasupraja@weblaze.co.in',  'Travel',      4250::numeric, 1, 'submitted'),
  ('EXP-310', 'samanetiakhila@weblaze.co.in', 'Client meal', 1800::numeric, 2, 'submitted'),
  ('EXP-309', 'korraswathi@weblaze.co.in',    'Equipment',  12400::numeric, 3, 'late'),
  ('EXP-308', 'koyyadaalekhya@weblaze.co.in','Travel',      2100::numeric, 4, 'missed'),
  ('EXP-307', 'mushnamshreya@weblaze.co.in',  'Software',    9999::numeric, 5, 'submitted')
) as v(claim_no, email, category, amount, days_ago, status)
join public.app_user u on u.email = v.email
on conflict (claim_no) do nothing;

insert into public.expense_approval (claim_id, stage, approver_id, status)
select c.id, v.stage, a.id, v.status::public.module_record_status
from (values
  ('EXP-311', 'Finance review', 'kothakapuakshith@weblaze.co.in', 'in_progress'),
  ('EXP-310', 'Manager',        'kothakapuakshith@weblaze.co.in', 'in_progress'),
  ('EXP-309', 'Finance review', 'kothakapuakshith@weblaze.co.in', 'blocked')
) as v(claim_no, stage, approver_email, status)
join public.expense_claim c on c.claim_no = v.claim_no
join public.app_user a on a.email = v.approver_email
where not exists (
  select 1 from public.expense_approval e where e.claim_id = c.id and e.stage = v.stage
);

-- ---- Diary ------------------------------------------------------------------
insert into public.diary_note (title, body, owner_id, shared, status)
select v.title, v.body, u.id, v.shared, v.status::public.module_record_status
from (values
  ('Vendor shortlist for stock audit', 'Three quotes received; compare by Friday.', 'srishanth@weblaze.co.in', true,  'in_progress'),
  ('Gate pass approvals — new flow',   'Draft the approval steps for outward passes.', 'korraswathi@weblaze.co.in', false, 'todo'),
  ('Payroll cut-off reminder',         'Cut-off is the 25th; send reminders.',       'samanetiakhila@weblaze.co.in', true, 'done'),
  ('Concern: AC in cabin 3',           'Logged with facilities; waiting on vendor.', 'pasulasupraja@weblaze.co.in', false, 'blocked')
) as v(title, body, email, shared, status)
join public.app_user u on u.email = v.email
where not exists (select 1 from public.diary_note n where n.title = v.title);

insert into public.diary_reminder (note_id, what, remind_at, status)
select n.id, v.what, now() + v.offset_hours * interval '1 hour', v.status::public.module_record_status
from (values
  ('Vendor shortlist for stock audit', 'Approve EXP-311',           4,  'todo'),
  ('Vendor shortlist for stock audit', 'Weekly stock count',        7,  'todo'),
  ('Payroll cut-off reminder',         'Payroll review',           18,  'todo'),
  ('Concern: AC in cabin 3',           'Reconcile Tally vouchers', -16,  'missed')
) as v(note_title, what, offset_hours, status)
join public.diary_note n on n.title = v.note_title
where not exists (select 1 from public.diary_reminder r where r.what = v.what);

-- ---- HR / Payroll -----------------------------------------------------------
insert into public.payroll_record (employee_id, period_month, gross, deductions, status)
select u.id, date_trunc('month', current_date)::date - interval '1 month', v.gross, v.deductions, v.status::public.module_record_status
from (values
  ('srishanth@weblaze.co.in',      150000::numeric, 18000::numeric, 'submitted'),
  ('kothakapuakshith@weblaze.co.in', 90000::numeric, 10800::numeric, 'submitted'),
  ('korraswathi@weblaze.co.in',     60000::numeric,  7200::numeric, 'in_progress'),
  ('pasulasupraja@weblaze.co.in',   48000::numeric,  5760::numeric, 'in_progress')
) as v(email, gross, deductions, status)
join public.app_user u on u.email = v.email
on conflict (employee_id, period_month) do nothing;

-- ---- Tally ------------------------------------------------------------------
insert into public.tally_ledger (account, group_name) values
  ('HDFC Current A/c', 'Bank'),
  ('Office Rent',      'Expenses'),
  ('Salary Payable',   'Liability'),
  ('Apex Traders',     'Sundry Debtors')
on conflict (account) do nothing;

insert into public.tally_voucher (voucher_no, voucher_date, voucher_type, ledger_id, amount, status)
select v.voucher_no, current_date - v.days_ago, v.voucher_type, l.id, v.amount, v.status::public.module_record_status
from (values
  ('PAY-0881', 2, 'Payment', 'Office Rent',      85000::numeric, 'submitted'),
  ('REC-0450', 3, 'Receipt', 'Apex Traders',    125000::numeric, 'submitted'),
  ('JRN-0233', 4, 'Journal', 'Salary Payable',   19200::numeric, 'late'),
  ('PAY-0880', 5, 'Payment', 'HDFC Current A/c',308000::numeric, 'submitted')
) as v(voucher_no, days_ago, voucher_type, ledger, amount, status)
join public.tally_ledger l on l.account = v.ledger
on conflict (voucher_no) do nothing;

-- ---- Report cards -----------------------------------------------------------
insert into public.report_card (employee_id, period_month, tasks_done, attendance_pct, score, status)
select u.id, date_trunc('month', current_date)::date - interval '1 month', v.tasks, v.att, v.score, v.status::public.module_record_status
from (values
  ('samanetiakhila@weblaze.co.in', 18, 96.0::numeric, 88.0::numeric, 'submitted'),
  ('korraswathi@weblaze.co.in',    14, 91.0::numeric, 81.0::numeric, 'submitted'),
  ('pasulasupraja@weblaze.co.in',   9, 78.0::numeric, 64.0::numeric, 'submitted'),
  ('yarraneeraja@weblaze.co.in',   11, 84.0::numeric, 72.0::numeric, 'submitted')
) as v(email, tasks, att, score, status)
join public.app_user u on u.email = v.email
on conflict (employee_id, period_month) do nothing;

-- ---- Concerns ---------------------------------------------------------------
insert into public.concern (subject, details, raised_by, severity, status)
select v.subject, v.details, u.id, v.severity::public.concern_severity, v.status::public.module_record_status
from (values
  ('Laptop fan noise from cabin desk 4', 'Loud grinding noise under load.',    'pasulasupraja@weblaze.co.in', 'high',   'in_progress'),
  ('Payroll deduction not reflected',    'Nov deduction missing on payslip.',  'korraswathi@weblaze.co.in',   'urgent', 'blocked'),
  ('Need second monitor for reports',    'Reports tab needs side-by-side.',    'samanetiakhila@weblaze.co.in','medium', 'todo'),
  ('Meeting room booking clash',         'Two teams booked room 2 at 3 PM.',   'yarraneeraja@weblaze.co.in',  'low',    'todo'),
  ('AC not cooling in cabin 3',          'Resolved after vendor visit.',       'pasulasupraja@weblaze.co.in', 'medium', 'done')
) as v(subject, details, email, severity, status)
join public.app_user u on u.email = v.email
where not exists (select 1 from public.concern c where c.subject = v.subject);

-- ---- Gate pass --------------------------------------------------------------
insert into public.gate_pass (pass_no, material, pass_type, requested_by, approved_by, status, due_at, returned_at)
select v.pass_no, v.material, v.pass_type::public.gate_pass_type, r.id, a.id, v.status::public.module_record_status,
       case when v.due_hours is null then null else now() + v.due_hours * interval '1 hour' end,
       case when v.returned then now() - interval '2 hours' else null end
from (values
  ('GP-1192', 'Laptop + charger',     'outward', 'korraswathi@weblaze.co.in',   'srishanth@weblaze.co.in', 'in_progress', 24,  false),
  ('GP-1191', 'Printer toner (6)',    'inward',  'samanetiakhila@weblaze.co.in','srishanth@weblaze.co.in', 'in_progress', 24,  false),
  ('GP-1187', 'Projector',            'outward', 'yarraneeraja@weblaze.co.in',  'srishanth@weblaze.co.in', 'late',       -6,  false),
  ('GP-1186', 'Courier sample box',   'inward',  'pasulasupraja@weblaze.co.in', null,                     'submitted',   12,  false),
  ('GP-1185', 'Stationery refill',    'inward',  'mushnamshreya@weblaze.co.in', 'srishanth@weblaze.co.in', 'done',      null, true)
) as v(pass_no, material, pass_type, requester_email, approver_email, status, due_hours, returned)
join public.app_user r on r.email = v.requester_email
left join public.app_user a on a.email = v.approver_email
on conflict (pass_no) do nothing;

-- ---- Inventory --------------------------------------------------------------
insert into public.inventory_item (sku, name, category, quantity, reorder_level, unit_price) values
  ('INV-1001', 'A4 paper ream',      'Stationery', 120, 20, 320),
  ('INV-1002', 'Toner cartridge',    'Printer',      4, 10, 2400),
  ('INV-1003', 'Laptop charger 65W', 'IT',           0,  5, 1800),
  ('INV-1004', 'First-aid refill',   'Safety',      18,  6, 450),
  ('INV-1010', 'Whiteboard markers', 'Stationery',   3, 12, 40),
  ('INV-1017', 'ID card blanks',     'Office',       5, 20, 15)
on conflict (sku) do nothing;

insert into public.inventory_movement (item_id, movement_type, quantity, moved_by, moved_at, note)
select i.id, v.mtype::public.inventory_movement_type, v.qty, u.id, now() - v.days_ago * interval '1 day', v.note
from (values
  ('INV-1001', 'issued',   -10, 'korraswathi@weblaze.co.in',   1, 'Print room stock'),
  ('INV-1002', 'received',    6, 'samanetiakhila@weblaze.co.in', 2, 'Vendor delivery'),
  ('INV-1003', 'issued',     -2, 'yarraneeraja@weblaze.co.in',  3, 'Field laptops')
) as v(sku, mtype, qty, email, days_ago, note)
join public.inventory_item i on i.sku = v.sku
join public.app_user u on u.email = v.email
where not exists (
  select 1 from public.inventory_movement m where m.item_id = i.id and m.note = v.note
);
