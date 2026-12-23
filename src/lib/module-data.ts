import 'server-only'

import { createClient } from '@/lib/supabase/server'
import { getModule, type ModuleMeta } from '@/lib/modules'
import type { ModulePreview, PreviewKpi, PreviewSection } from '@/lib/module-previews'

// ============================================================================
// Module data loader
//
// Reads a module's live rows from Supabase and shapes them into the same
// ModulePreview structure the screen already renders, so the UI did not need
// a rewrite when the modules got backing tables. All reads go through the
// caller's RLS-scoped client (never the service role).
//
// Every section is capped at PREVIEW_ROWS; the footnote reports the real
// total via a count query so the cap stays visible.
// ============================================================================

const PREVIEW_ROWS = 8

const inr = (n: number | null | undefined) =>
  `₹${Number(n ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`

const dateLabel = (d: string | null | undefined) =>
  d
    ? new Date(d).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—'

const monthLabel = (d: string | null | undefined) =>
  d
    ? new Date(d).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
    : '—'

type Row = Record<string, any>
export type DataRow = Row

type Sec = Omit<PreviewSection, 'columns' | 'rows' | 'footnote'> & {
  columns: PreviewSection['columns']
  rows: Row[]
  total: number
}

const section = (
  name: string,
  columns: PreviewSection['columns'],
  rows: Row[],
  total: number
): Sec => ({ name, columns, rows, total })

/** Shape a section, applying the row cap and the footnote. */
function finalize(s: Sec): PreviewSection {
  return {
    name: s.name,
    columns: s.columns,
    rows: s.rows.slice(0, PREVIEW_ROWS),
    footnote: `Showing ${Math.min(s.rows.length, PREVIEW_ROWS)} of ${s.total} ${s.name.toLowerCase()}`,
  }
}

export async function getModuleData(
  module: ModuleMeta,
  isAdmin: boolean
): Promise<ModulePreview> {
  const supabase = await createClient()
  const { kpis, sections } = await load(supabase, module.slug, isAdmin)

  return {
    kpis,
    sections: sections.map(finalize),
  }
}

async function load(
  supabase: Awaited<ReturnType<typeof createClient>>,
  slug: string,
  isAdmin: boolean
): Promise<{ kpis: PreviewKpi[]; sections: Sec[] }> {
  switch (slug) {
    // ------------------------------------------------------------------ finance
    case 'finance': {
      const [txns, budgets, accounts] = await Promise.all([
        supabase
          .from('finance_transaction')
          .select('id, txn_date, reference, party, amount, direction, status')
          .order('txn_date', { ascending: false }),
        supabase
          .from('finance_budget')
          .select('head, budget_amount, spent_amount, period_start')
          .order('head'),
        supabase.from('finance_account').select('name, opening_balance'),
      ])

      const txnRows = (txns.data ?? []) as Row[]
      const budgetRows = (budgets.data ?? []) as Row[]
      const accRows = (accounts.data ?? []) as Row[]

      const inflow = txnRows.filter((t) => t.direction === 'inflow').reduce((s, t) => s + Number(t.amount), 0)
      const outflow = txnRows.filter((t) => t.direction === 'outflow').reduce((s, t) => s + Number(t.amount), 0)

      // Month rollup computed in memory from the fetched transactions.
      const byMonth = new Map<string, { inflow: number; outflow: number }>()
      for (const t of txnRows) {
        const key = String(t.txn_date).slice(0, 7)
        const m = byMonth.get(key) ?? { inflow: 0, outflow: 0 }
        if (t.direction === 'inflow') m.inflow += Number(t.amount)
        else m.outflow += Number(t.amount)
        byMonth.set(key, m)
      }

      return {
        kpis: [
          { label: 'Cash balance', value: inr(accRows.reduce((s, a) => s + Number(a.opening_balance), 0)), hint: `across ${accRows.length} accounts`, tone: 'positive' },
          { label: 'Receivables', value: inr(inflow), hint: 'all recorded inflows', tone: 'warning' },
          { label: 'Payables', value: inr(outflow), hint: 'all recorded outflows', tone: 'negative' },
          { label: 'Net', value: inr(inflow - outflow), hint: 'inflow − outflow', tone: 'partial' },
        ],
        sections: [
          section(
            'Overview',
            [
              { key: 'month', label: 'Month' },
              { key: 'inflow', label: 'Inflow', align: 'right', kind: 'numeric' },
              { key: 'outflow', label: 'Outflow', align: 'right', kind: 'numeric' },
              { key: 'net', label: 'Net', align: 'right', kind: 'numeric' },
            ],
            [...byMonth.entries()].map(([month, m]) => ({
              month,
              inflow: inr(m.inflow),
              outflow: inr(m.outflow),
              net: inr(m.inflow - m.outflow),
            })),
            byMonth.size
          ),
          section(
            'Transactions',
            [
              { key: 'date', label: 'Date', kind: 'date' },
              { key: 'ref', label: 'Reference' },
              { key: 'party', label: 'Party' },
              { key: 'amount', label: 'Amount', align: 'right', kind: 'numeric' },
              { key: 'status', label: 'Status', kind: 'status' },
            ],
            txnRows.map((t) => ({
              __id: t.id,
              date: dateLabel(t.txn_date),
              ref: t.reference,
              party: t.party,
              amount: inr(t.amount),
              status: t.status,
            })),
            txnRows.length
          ),
          section(
            'Budgets',
            [
              { key: 'head', label: 'Budget head' },
              { key: 'budget', label: 'Budget', align: 'right', kind: 'numeric' },
              { key: 'spent', label: 'Spent', align: 'right', kind: 'numeric' },
              { key: 'remaining', label: 'Remaining', align: 'right', kind: 'numeric' },
            ],
            budgetRows.map((b) => ({
              head: b.head,
              budget: inr(b.budget_amount),
              spent: inr(b.spent_amount),
              remaining: inr(Number(b.budget_amount) - Number(b.spent_amount)),
            })),
            budgetRows.length
          ),
        ],
      }
    }

    // ----------------------------------------------------------------- expenses
    case 'expenses': {
      const [claims, approvals] = await Promise.all([
        supabase
          .from('expense_claim')
          .select('id, claim_no, category, amount, claim_date, status, employee:app_user(name)')
          .order('claim_date', { ascending: false }),
        supabase
          .from('expense_approval')
          .select('stage, status, claim:expense_claim(claim_no, amount, employee:app_user(name))')
          .order('created_at', { ascending: false }),
      ])

      const claimRows = (claims.data ?? []) as Row[]
      const approvalRows = (approvals.data ?? []) as Row[]

      const pending = claimRows.filter((c) => c.status === 'submitted' || c.status === 'in_progress').length
      const approved = claimRows.filter((c) => c.status === 'done').length
      const rejected = claimRows.filter((c) => c.status === 'missed' || c.status === 'blocked').length

      const cats = new Map<string, { claims: number; total: number }>()
      for (const c of claimRows) {
        const e = cats.get(c.category) ?? { claims: 0, total: 0 }
        e.claims += 1
        e.total += Number(c.amount)
        cats.set(c.category, e)
      }

      return {
        kpis: [
          { label: 'Pending claims', value: String(pending), hint: 'awaiting approval', tone: 'warning' },
          { label: 'Approved', value: String(approved), hint: `${inr(claimRows.filter((c) => c.status === 'done').reduce((s, c) => s + Number(c.amount), 0))} total`, tone: 'positive' },
          { label: 'Rejected / blocked', value: String(rejected), hint: 'needs re-submission', tone: 'negative' },
          { label: 'Claims recorded', value: String(claimRows.length), hint: 'all time', tone: 'partial' },
        ],
        sections: [
          section(
            'Claims',
            [
              { key: 'id', label: 'Claim' },
              { key: 'employee', label: 'Employee' },
              { key: 'category', label: 'Category' },
              { key: 'amount', label: 'Amount', align: 'right', kind: 'numeric' },
              { key: 'date', label: 'Date', kind: 'date' },
              { key: 'status', label: 'Status', kind: 'status' },
            ],
            claimRows.map((c) => ({
              __id: c.id,
              id: c.claim_no,
              employee: c.employee?.name ?? '—',
              category: c.category,
              amount: inr(c.amount),
              date: dateLabel(c.claim_date),
              status: c.status,
            })),
            claimRows.length
          ),
          section(
            'Approvals',
            [
              { key: 'id', label: 'Claim' },
              { key: 'employee', label: 'Employee' },
              { key: 'amount', label: 'Amount', align: 'right', kind: 'numeric' },
              { key: 'stage', label: 'Stage' },
              { key: 'status', label: 'Status', kind: 'status' },
            ],
            approvalRows.map((a) => ({
              id: a.claim?.claim_no ?? '—',
              employee: a.claim?.employee?.name ?? '—',
              amount: inr(a.claim?.amount),
              stage: a.stage,
              status: a.status,
            })),
            approvalRows.length
          ),
          section(
            'Categories',
            [
              { key: 'category', label: 'Category' },
              { key: 'claims', label: 'Claims', align: 'right', kind: 'numeric' },
              { key: 'total', label: 'Total', align: 'right', kind: 'numeric' },
            ],
            [...cats.entries()].map(([category, v]) => ({
              category,
              claims: v.claims,
              total: inr(v.total),
            })),
            cats.size
          ),
        ],
      }
    }

    // -------------------------------------------------------------------- diary
    case 'diary': {
      const [notes, reminders] = await Promise.all([
        supabase
          .from('diary_note')
          .select('id, title, status, created_at, shared, owner:app_user(name)')
          .order('created_at', { ascending: false }),
        supabase
          .from('diary_reminder')
          .select('what, remind_at, status')
          .order('remind_at'),
      ])

      const noteRows = (notes.data ?? []) as Row[]
      const reminderRows = (reminders.data ?? []) as Row[]

      return {
        kpis: [
          { label: 'Notes', value: String(noteRows.length), hint: `${noteRows.filter((n) => n.shared).length} shared with team`, tone: 'partial' },
          { label: 'Reminders due', value: String(reminderRows.filter((r) => r.status === 'todo').length), hint: 'open', tone: 'warning' },
          { label: 'Overdue', value: String(reminderRows.filter((r) => r.status === 'missed').length), hint: 'missed', tone: 'negative' },
          { label: 'Completed', value: String(noteRows.filter((n) => n.status === 'done').length), hint: 'notes done', tone: 'positive' },
        ],
        sections: [
          section(
            'Notes',
            [
              { key: 'date', label: 'Date', kind: 'date' },
              { key: 'title', label: 'Note' },
              { key: 'owner', label: 'Owner' },
              { key: 'status', label: 'Status', kind: 'status' },
            ],
            noteRows.map((n) => ({
              __id: n.id,
              date: dateLabel(n.created_at),
              title: n.title,
              owner: n.owner?.name ?? '—',
              status: n.status,
            })),
            noteRows.length
          ),
          section(
            'Reminders',
            [
              { key: 'when', label: 'When', kind: 'date' },
              { key: 'what', label: 'Reminder' },
              { key: 'status', label: 'Status', kind: 'status' },
            ],
            reminderRows.map((r) => ({
              when: dateLabel(r.remind_at),
              what: r.what,
              status: r.status,
            })),
            reminderRows.length
          ),
        ],
      }
    }

    // --------------------------------------------------------------- hr-payroll
    case 'hr-payroll': {
      const [payroll, users] = await Promise.all([
        supabase
          .from('payroll_record')
          .select('period_month, gross, deductions, net, status, employee:app_user(name, created_at, department:department(name))')
          .order('period_month', { ascending: false }),
        supabase.from('app_user').select('id, name, created_at, status, department:department(name)').order('name'),
      ])

      const payRows = (payroll.data ?? []) as Row[]
      const userRows = (users.data ?? []) as Row[]

      const thisMonth = payRows.filter((p) => p.period_month === payRows[0]?.period_month)
      const gross = thisMonth.reduce((s, p) => s + Number(p.gross), 0)
      const ded = thisMonth.reduce((s, p) => s + Number(p.deductions), 0)

      // Salary bands grouped from the latest month's records.
      const bands = new Map<string, { count: number; monthly: number }>()
      for (const p of thisMonth) {
        const g = Number(p.gross)
        const band = g >= 120000 ? 'L4 — Lead' : g >= 80000 ? 'L3 — Senior' : g >= 55000 ? 'L2 — Engineer' : 'L1 — Associate'
        const b = bands.get(band) ?? { count: 0, monthly: 0 }
        b.count += 1
        b.monthly += g
        bands.set(band, b)
      }

      return {
        kpis: [
          { label: 'Headcount', value: String(userRows.length), hint: `${userRows.filter((u) => u.status === 'active').length} active`, tone: 'partial' },
          { label: 'Payroll this month', value: inr(gross), hint: 'gross', tone: 'positive' },
          { label: 'Deductions', value: inr(ded), hint: 'this month', tone: 'warning' },
          { label: 'Net payable', value: inr(gross - ded), hint: 'this month', tone: 'negative' },
        ],
        sections: [
          section(
            'Employees',
            [
              { key: 'name', label: 'Name' },
              { key: 'dept', label: 'Department' },
              { key: 'joined', label: 'Joined', kind: 'date' },
              { key: 'status', label: 'Status', kind: 'status' },
            ],
            userRows.map((u) => ({
              name: u.name,
              dept: u.department?.name ?? '—',
              joined: dateLabel(u.created_at),
              status: u.status,
            })),
            userRows.length
          ),
          section(
            'Salary',
            [
              { key: 'band', label: 'Band' },
              { key: 'count', label: 'Employees', align: 'right', kind: 'numeric' },
              { key: 'monthly', label: 'Monthly cost', align: 'right', kind: 'numeric' },
            ],
            [...bands.entries()].map(([band, v]) => ({
              band,
              count: v.count,
              monthly: inr(v.monthly),
            })),
            bands.size
          ),
          section(
            'Payslips',
            [
              { key: 'month', label: 'Month' },
              { key: 'gross', label: 'Gross', align: 'right', kind: 'numeric' },
              { key: 'deductions', label: 'Deductions', align: 'right', kind: 'numeric' },
              { key: 'net', label: 'Net', align: 'right', kind: 'numeric' },
              { key: 'status', label: 'Status', kind: 'status' },
            ],
            payRows.map((p) => ({
              month: monthLabel(p.period_month),
              gross: inr(p.gross),
              deductions: inr(p.deductions),
              net: inr(p.net),
              status: p.status,
            })),
            payRows.length
          ),
        ],
      }
    }

    // -------------------------------------------------------------------- tally
    case 'tally': {
      const [ledgers, vouchers] = await Promise.all([
        supabase.from('tally_ledger').select('account, group_name').order('account'),
        supabase
          .from('tally_voucher')
          .select('voucher_no, voucher_date, voucher_type, amount, status, ledger:tally_ledger(account)')
          .order('voucher_date', { ascending: false }),
      ])

      const ledgerRows = (ledgers.data ?? []) as Row[]
      const voucherRows = (vouchers.data ?? []) as Row[]
      const unreconciled = voucherRows.filter((v) => v.status !== 'done').length

      return {
        kpis: [
          { label: 'Ledger accounts', value: String(ledgerRows.length), hint: 'active ledgers', tone: 'partial' },
          { label: 'Vouchers', value: String(voucherRows.length), hint: `${unreconciled} not reconciled`, tone: 'warning' },
          { label: 'Voucher value', value: inr(voucherRows.reduce((s, v) => s + Number(v.amount), 0)), hint: 'all vouchers', tone: 'positive' },
          { label: 'Unreconciled', value: String(unreconciled), hint: 'needs review', tone: 'negative' },
        ],
        sections: [
          section(
            'Ledgers',
            [
              { key: 'account', label: 'Account' },
              { key: 'group', label: 'Group' },
            ],
            ledgerRows.map((l) => ({ account: l.account, group: l.group_name })),
            ledgerRows.length
          ),
          section(
            'Vouchers',
            [
              { key: 'no', label: 'Voucher' },
              { key: 'date', label: 'Date', kind: 'date' },
              { key: 'type', label: 'Type' },
              { key: 'amount', label: 'Amount', align: 'right', kind: 'numeric' },
              { key: 'status', label: 'Status', kind: 'status' },
            ],
            voucherRows.map((v) => ({
              no: v.voucher_no,
              date: dateLabel(v.voucher_date),
              type: v.voucher_type,
              amount: inr(v.amount),
              status: v.status,
            })),
            voucherRows.length
          ),
          section(
            'Reconciliation',
            [
              { key: 'account', label: 'Ledger' },
              { key: 'vouchers', label: 'Vouchers', align: 'right', kind: 'numeric' },
              { key: 'unmatched', label: 'Unmatched', align: 'right', kind: 'numeric' },
              { key: 'status', label: 'Status', kind: 'status' },
            ],
            ledgerRows.map((l) => {
              const vs = voucherRows.filter((v) => v.ledger?.account === l.account)
              const unmatched = vs.filter((v) => v.status !== 'done').length
              return {
                account: l.account,
                vouchers: vs.length,
                unmatched,
                status: unmatched === 0 ? 'done' : 'in_progress',
              }
            }),
            ledgerRows.length
          ),
        ],
      }
    }

    // ------------------------------------------------------------- report-cards
    case 'report-cards': {
      const { data } = await supabase
        .from('report_card')
        .select('period_month, tasks_done, attendance_pct, score, status, employee:app_user(name, department:department(name))')
        .order('period_month', { ascending: false })

      const rows = (data ?? []) as Row[]

      const byPeriod = new Map<string, { count: number; total: number }>()
      for (const r of rows) {
        const e = byPeriod.get(r.period_month) ?? { count: 0, total: 0 }
        e.count += 1
        e.total += Number(r.score)
        byPeriod.set(r.period_month, e)
      }

      const avg = rows.length ? rows.reduce((s, r) => s + Number(r.score), 0) / rows.length : 0
      const attAvg = rows.length ? rows.reduce((s, r) => s + Number(r.attendance_pct), 0) / rows.length : 0
      const below = rows.filter((r) => Number(r.score) < 70).length

      return {
        kpis: [
          { label: 'Reports generated', value: String(rows.length), hint: 'all periods', tone: 'positive' },
          { label: 'Avg. score', value: `${Math.round(avg)}%`, hint: 'across employees', tone: 'partial' },
          { label: 'Attendance component', value: `${Math.round(attAvg)}%`, hint: 'org-wide', tone: 'positive' },
          { label: 'Below threshold', value: String(below), hint: 'need review', tone: 'negative' },
        ],
        sections: [
          section(
            'Overview',
            [
              { key: 'period', label: 'Period' },
              { key: 'generated', label: 'Generated', align: 'right', kind: 'numeric' },
              { key: 'avg', label: 'Avg. score', align: 'right', kind: 'numeric' },
              { key: 'status', label: 'Status', kind: 'status' },
            ],
            [...byPeriod.entries()].map(([period, p]) => ({
              period: monthLabel(period),
              generated: p.count,
              avg: `${Math.round(p.total / p.count)}%`,
              status: 'submitted',
            })),
            byPeriod.size
          ),
          section(
            'By Employee',
            [
              { key: 'name', label: 'Employee' },
              { key: 'dept', label: 'Department' },
              { key: 'tasks', label: 'Tasks', align: 'right', kind: 'numeric' },
              { key: 'attendance', label: 'Attendance', align: 'right', kind: 'numeric' },
              { key: 'score', label: 'Score', align: 'right', kind: 'numeric' },
            ],
            rows.map((r) => ({
              name: r.employee?.name ?? '—',
              dept: r.employee?.department?.name ?? '—',
              tasks: r.tasks_done,
              attendance: `${Math.round(Number(r.attendance_pct))}%`,
              score: `${Math.round(Number(r.score))}%`,
            })),
            rows.length
          ),
          section(
            'Download',
            [
              { key: 'file', label: 'File' },
              { key: 'format', label: 'Format' },
              { key: 'status', label: 'Status', kind: 'status' },
            ],
            [...byPeriod.keys()].map((period) => ({
              file: `Report card data — ${monthLabel(period)}`,
              format: 'CSV (via export)',
              status: 'submitted',
            })),
            byPeriod.size
          ),
        ],
      }
    }

    // ----------------------------------------------------------------- concerns
    case 'concerns': {
      const { data } = await supabase
        .from('concern')
        .select('id, subject, severity, status, resolved_at, created_at, raiser:app_user(name)')
        .order('created_at', { ascending: false })

      const rows = (data ?? []) as Row[]
      const open = rows.filter((r) => r.status !== 'done')
      const resolved = rows.filter((r) => r.status === 'done')

      return {
        kpis: [
          { label: 'Open', value: String(open.length), hint: `${open.filter((r) => r.severity === 'high' || r.severity === 'urgent').length} high severity`, tone: 'negative' },
          { label: 'Resolved', value: String(resolved.length), hint: 'closed concerns', tone: 'positive' },
          { label: 'Blocked', value: String(rows.filter((r) => r.status === 'blocked').length), hint: 'awaiting reply', tone: 'warning' },
          { label: 'Escalated', value: String(rows.filter((r) => r.severity === 'urgent').length), hint: 'urgent severity', tone: 'partial' },
        ],
        sections: [
          section(
            'Open',
            [
              { key: 'id', label: 'ID' },
              { key: 'subject', label: 'Subject' },
              { key: 'raised_by', label: 'Raised by' },
              { key: 'severity', label: 'Severity', kind: 'status' },
              { key: 'status', label: 'Status', kind: 'status' },
            ],
            open.map((r) => ({
              __id: r.id,
              id: String(r.id).slice(0, 8),
              subject: r.subject,
              raised_by: r.raiser?.name ?? '—',
              severity: r.severity,
              status: r.status,
            })),
            open.length
          ),
          section(
            'Resolved',
            [
              { key: 'id', label: 'ID' },
              { key: 'subject', label: 'Subject' },
              { key: 'raised_by', label: 'Raised by' },
              { key: 'closed', label: 'Closed', kind: 'date' },
              { key: 'status', label: 'Status', kind: 'status' },
            ],
            resolved.map((r) => ({
              __id: r.id,
              id: String(r.id).slice(0, 8),
              subject: r.subject,
              raised_by: r.raiser?.name ?? '—',
              closed: dateLabel(r.resolved_at),
              status: r.status,
            })),
            resolved.length
          ),
        ],
      }
    }

    // ---------------------------------------------------------------- gate-pass
    case 'gate-pass': {
      const { data } = await supabase
        .from('gate_pass')
        .select('id, pass_no, material, pass_type, status, requested_at, due_at, requester:app_user!gate_pass_requested_by_fkey(name), approver:app_user!gate_pass_approved_by_fkey(name)')
        .order('requested_at', { ascending: false })

      const rows = (data ?? []) as Row[]
      const pending = rows.filter((r) => r.status === 'submitted' || r.status === 'in_progress')
      const overdue = rows.filter((r) => r.status === 'late')
      const closed = rows.filter((r) => r.status === 'done')

      return {
        kpis: [
          { label: 'Pending approval', value: String(pending.length), hint: 'awaiting action', tone: 'warning' },
          { label: 'Approved / closed', value: String(closed.length), hint: 'completed passes', tone: 'positive' },
          { label: 'Overdue returns', value: String(overdue.length), hint: 'past due', tone: 'negative' },
          { label: 'Total passes', value: String(rows.length), hint: 'all time', tone: 'partial' },
        ],
        sections: [
          section(
            'Requests',
            [
              { key: 'no', label: 'Pass' },
              { key: 'item', label: 'Material' },
              { key: 'type', label: 'Type' },
              { key: 'by', label: 'Requested by' },
              { key: 'status', label: 'Status', kind: 'status' },
            ],
            rows.map((r) => ({
              __id: r.id,
              no: r.pass_no,
              item: r.material,
              type: r.pass_type,
              by: r.requester?.name ?? '—',
              status: r.status,
            })),
            rows.length
          ),
          section(
            'Approvals',
            [
              { key: 'no', label: 'Pass' },
              { key: 'item', label: 'Material' },
              { key: 'requested', label: 'Requested', kind: 'date' },
              { key: 'approver', label: 'Approver' },
              { key: 'status', label: 'Status', kind: 'status' },
            ],
            pending.map((r) => ({
              __id: r.id,
              no: r.pass_no,
              item: r.material,
              requested: dateLabel(r.requested_at),
              approver: r.approver?.name ?? 'Unassigned',
              status: r.status,
            })),
            pending.length
          ),
          section(
            'History',
            [
              { key: 'no', label: 'Pass' },
              { key: 'item', label: 'Material' },
              { key: 'date', label: 'Date', kind: 'date' },
              { key: 'status', label: 'Status', kind: 'status' },
            ],
            closed.map((r) => ({
              __id: r.id,
              no: r.pass_no,
              item: r.material,
              date: dateLabel(r.requested_at),
              status: r.status,
            })),
            closed.length
          ),
        ],
      }
    }

    // ---------------------------------------------------------------- inventory
    case 'inventory': {
      const [items, movements] = await Promise.all([
        supabase
          .from('inventory_item')
          .select('sku, name, category, quantity, reorder_level, unit_price')
          .order('name'),
        supabase
          .from('inventory_movement')
          .select('movement_type, quantity, moved_at, note, item:inventory_item(name), mover:app_user(name)')
          .order('moved_at', { ascending: false }),
      ])

      const itemRows = (items.data ?? []) as Row[]
      const moveRows = (movements.data ?? []) as Row[]
      const low = itemRows.filter((i) => Number(i.quantity) > 0 && Number(i.quantity) <= Number(i.reorder_level))
      const out = itemRows.filter((i) => Number(i.quantity) === 0)
      const value = itemRows.reduce((s, i) => s + Number(i.quantity) * Number(i.unit_price), 0)
      const cats = new Set(itemRows.map((i) => i.category))

      return {
        kpis: [
          { label: 'Items tracked', value: String(itemRows.length), hint: `across ${cats.size} categories`, tone: 'partial' },
          { label: 'Low stock', value: String(low.length), hint: 'below reorder level', tone: 'warning' },
          { label: 'Out of stock', value: String(out.length), hint: 'needs purchase order', tone: 'negative' },
          { label: 'Stock value', value: inr(value), hint: 'as of today', tone: 'positive' },
        ],
        sections: [
          section(
            'Items',
            [
              { key: 'sku', label: 'SKU' },
              { key: 'item', label: 'Item' },
              { key: 'category', label: 'Category' },
              { key: 'qty', label: 'Qty', align: 'right', kind: 'numeric' },
              { key: 'status', label: 'Status', kind: 'status' },
            ],
            itemRows.map((i) => ({
              sku: i.sku,
              item: i.name,
              category: i.category,
              qty: i.quantity,
              status: Number(i.quantity) === 0 ? 'absent' : Number(i.quantity) <= Number(i.reorder_level) ? 'late' : 'done',
            })),
            itemRows.length
          ),
          section(
            'Low Stock',
            [
              { key: 'sku', label: 'SKU' },
              { key: 'item', label: 'Item' },
              { key: 'qty', label: 'On hand', align: 'right', kind: 'numeric' },
              { key: 'reorder', label: 'Reorder at', align: 'right', kind: 'numeric' },
            ],
            low.map((i) => ({ sku: i.sku, item: i.name, qty: i.quantity, reorder: i.reorder_level })),
            low.length
          ),
          section(
            'Movements',
            [
              { key: 'date', label: 'Date', kind: 'date' },
              { key: 'item', label: 'Item' },
              { key: 'type', label: 'Type' },
              { key: 'qty', label: 'Qty', align: 'right', kind: 'numeric' },
              { key: 'by', label: 'By' },
            ],
            moveRows.map((m) => ({
              date: dateLabel(m.moved_at),
              item: m.item?.name ?? '—',
              type: m.movement_type,
              qty: m.quantity,
              by: m.mover?.name ?? '—',
            })),
            moveRows.length
          ),
        ],
      }
    }

    default:
      return { kpis: [], sections: [] }
  }
}

/** Module with a data loader (everything except modules on their own routes). */
export function hasModuleData(m: ModuleMeta): boolean {
  return !m.href && Boolean(getModule(m.slug))
}
