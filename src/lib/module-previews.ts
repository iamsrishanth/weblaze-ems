import type { StatusTone } from '@/components/status'

// ============================================================================
// Module preview content
//
// Representative sample data for the UI-only module screens. Nothing here is
// read from or written to the database: the preview screens render this so
// the layout, tables, filters and states can be reviewed before the modules
// get their backing tables. Numbers are realistic but fictional.
// ============================================================================

export interface PreviewKpi {
  label: string
  value: string
  hint: string
  tone?: StatusTone
}

export interface PreviewColumn {
  key: string
  label: string
  /** `numeric` renders right-aligned in the mono face. */
  align?: 'left' | 'right'
  /** `status` renders the cell through <StatusPill>. */
  kind?: 'text' | 'numeric' | 'status' | 'date'
}

export type PreviewRow = Record<string, string | number>

export interface PreviewSection {
  /** Matches one of the module's `sections` entries. */
  name: string
  columns: PreviewColumn[]
  rows: PreviewRow[]
  /** Row count shown in the section footer. */
  footnote: string
}

export interface ModulePreview {
  kpis: PreviewKpi[]
  sections: PreviewSection[]
}

const inr = (n: number) =>
  `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`

// ----------------------------------------------------------------------------
// Registry
// ----------------------------------------------------------------------------

export const MODULE_PREVIEWS: Record<string, ModulePreview> = {
  finance: {
    kpis: [
      { label: 'Cash balance', value: inr(18_42_500), hint: 'across 3 accounts', tone: 'positive' },
      { label: 'Receivables', value: inr(6_15_000), hint: '4 invoices open', tone: 'warning' },
      { label: 'Payables', value: inr(3_08_000), hint: 'due this month', tone: 'negative' },
      { label: 'Net this month', value: inr(2_74_300), hint: 'vs ₹1.9L last month', tone: 'partial' },
    ],
    sections: [
      {
        name: 'Overview',
        columns: [
          { key: 'month', label: 'Month' },
          { key: 'inflow', label: 'Inflow', align: 'right', kind: 'numeric' },
          { key: 'outflow', label: 'Outflow', align: 'right', kind: 'numeric' },
          { key: 'net', label: 'Net', align: 'right', kind: 'numeric' },
          { key: 'status', label: 'Status', kind: 'status' },
        ],
        rows: [
          { month: 'Sep 2026', inflow: inr(9_80_000), outflow: inr(7_05_700), net: inr(2_74_300), status: 'closed' },
          { month: 'Aug 2026', inflow: inr(8_40_000), outflow: inr(6_52_100), net: inr(1_87_900), status: 'closed' },
          { month: 'Jul 2026', inflow: inr(7_95_000), outflow: inr(6_88_400), net: inr(1_06_600), status: 'closed' },
          { month: 'Oct 2026', inflow: inr(3_20_000), outflow: inr(2_45_000), net: inr(75_000), status: 'in_progress' },
        ],
        footnote: 'Showing 4 of 4 months',
      },
      {
        name: 'Transactions',
        columns: [
          { key: 'date', label: 'Date', kind: 'date' },
          { key: 'ref', label: 'Reference' },
          { key: 'party', label: 'Party' },
          { key: 'amount', label: 'Amount', align: 'right', kind: 'numeric' },
          { key: 'status', label: 'Status', kind: 'status' },
        ],
        rows: [
          { date: '18 Dec 2026', ref: 'FIN-2041', party: 'Apex Traders', amount: inr(1_25_000), status: 'submitted' },
          { date: '17 Dec 2026', ref: 'FIN-2040', party: 'Sunrise Logistics', amount: inr(48_500), status: 'submitted' },
          { date: '16 Dec 2026', ref: 'FIN-2039', party: 'Office Rent', amount: inr(85_000), status: 'submitted' },
          { date: '15 Dec 2026', ref: 'FIN-2038', party: 'Metro Supplies', amount: inr(19_200), status: 'late' },
          { date: '14 Dec 2026', ref: 'FIN-2037', party: 'Client retainer', amount: inr(3_00_000), status: 'submitted' },
        ],
        footnote: 'Showing 5 of 128 transactions',
      },
      {
        name: 'Budgets',
        columns: [
          { key: 'head', label: 'Budget head' },
          { key: 'budget', label: 'Budget', align: 'right', kind: 'numeric' },
          { key: 'spent', label: 'Spent', align: 'right', kind: 'numeric' },
          { key: 'remaining', label: 'Remaining', align: 'right', kind: 'numeric' },
          { key: 'status', label: 'Status', kind: 'status' },
        ],
        rows: [
          { head: 'Operations', budget: inr(4_00_000), spent: inr(2_90_000), remaining: inr(1_10_000), status: 'done' },
          { head: 'Marketing', budget: inr(2_50_000), spent: inr(2_35_000), remaining: inr(15_000), status: 'late' },
          { head: 'Payroll', budget: inr(6_00_000), spent: inr(3_80_000), remaining: inr(2_20_000), status: 'done' },
          { head: 'Equipment', budget: inr(1_50_000), spent: inr(1_62_000), remaining: inr(-12_000), status: 'overdue' },
        ],
        footnote: 'Showing 4 of 4 budget heads',
      },
    ],
  },

  expenses: {
    kpis: [
      { label: 'Pending claims', value: '7', hint: 'awaiting approval', tone: 'warning' },
      { label: 'Approved this month', value: '23', hint: '₹1.4L reimbursed', tone: 'positive' },
      { label: 'Rejected', value: '2', hint: 'needs re-submission', tone: 'negative' },
      { label: 'Avg. approval time', value: '1.8 d', hint: 'target 2 days', tone: 'partial' },
    ],
    sections: [
      {
        name: 'Claims',
        columns: [
          { key: 'id', label: 'Claim' },
          { key: 'employee', label: 'Employee' },
          { key: 'category', label: 'Category' },
          { key: 'amount', label: 'Amount', align: 'right', kind: 'numeric' },
          { key: 'date', label: 'Date', kind: 'date' },
          { key: 'status', label: 'Status', kind: 'status' },
        ],
        rows: [
          { id: 'EXP-311', employee: 'Ravi Kumar', category: 'Travel', amount: inr(4_250), date: '18 Dec 2026', status: 'submitted' },
          { id: 'EXP-310', employee: 'Priya Sharma', category: 'Client meal', amount: inr(1_800), date: '17 Dec 2026', status: 'submitted' },
          { id: 'EXP-309', employee: 'Arjun Reddy', category: 'Equipment', amount: inr(12_400), date: '16 Dec 2026', status: 'late' },
          { id: 'EXP-308', employee: 'Sneha Patel', category: 'Travel', amount: inr(2_100), date: '15 Dec 2026', status: 'missed' },
          { id: 'EXP-307', employee: 'Ravi Kumar', category: 'Software', amount: inr(9_999), date: '14 Dec 2026', status: 'submitted' },
        ],
        footnote: 'Showing 5 of 32 claims',
      },
      {
        name: 'Approvals',
        columns: [
          { key: 'id', label: 'Claim' },
          { key: 'employee', label: 'Employee' },
          { key: 'amount', label: 'Amount', align: 'right', kind: 'numeric' },
          { key: 'stage', label: 'Stage' },
          { key: 'status', label: 'Status', kind: 'status' },
        ],
        rows: [
          { id: 'EXP-311', employee: 'Ravi Kumar', amount: inr(4_250), stage: 'Finance review', status: 'in_progress' },
          { id: 'EXP-310', employee: 'Priya Sharma', amount: inr(1_800), stage: 'Manager', status: 'in_progress' },
          { id: 'EXP-309', employee: 'Arjun Reddy', amount: inr(12_400), stage: 'Finance review', status: 'blocked' },
        ],
        footnote: 'Showing 3 of 7 pending approvals',
      },
      {
        name: 'Categories',
        columns: [
          { key: 'category', label: 'Category' },
          { key: 'claims', label: 'Claims', align: 'right', kind: 'numeric' },
          { key: 'total', label: 'Total', align: 'right', kind: 'numeric' },
        ],
        rows: [
          { category: 'Travel', claims: 14, total: inr(38_400) },
          { category: 'Equipment', claims: 5, total: inr(52_900) },
          { category: 'Client meal', claims: 8, total: inr(11_200) },
          { category: 'Software', claims: 4, total: inr(29_996) },
        ],
        footnote: 'Showing 4 of 4 categories',
      },
    ],
  },

  diary: {
    kpis: [
      { label: 'Notes this week', value: '12', hint: '4 shared with team', tone: 'partial' },
      { label: 'Reminders due', value: '3', hint: 'next: today 4 PM', tone: 'warning' },
      { label: 'Follow-ups open', value: '5', hint: '2 overdue', tone: 'negative' },
      { label: 'Completed', value: '9', hint: 'this month', tone: 'positive' },
    ],
    sections: [
      {
        name: 'Notes',
        columns: [
          { key: 'date', label: 'Date', kind: 'date' },
          { key: 'title', label: 'Note' },
          { key: 'owner', label: 'Owner' },
          { key: 'status', label: 'Status', kind: 'status' },
        ],
        rows: [
          { date: '19 Dec 2026', title: 'Vendor shortlist for stock audit', owner: 'Srishanth', status: 'in_progress' },
          { date: '18 Dec 2026', title: 'Gate pass approvals — new flow', owner: 'Ravi Kumar', status: 'todo' },
          { date: '17 Dec 2026', title: 'Payroll cut-off reminder', owner: 'Priya Sharma', status: 'done' },
          { date: '16 Dec 2026', title: 'Concern: AC in cabin 3', owner: 'Sneha Patel', status: 'blocked' },
        ],
        footnote: 'Showing 4 of 26 notes',
      },
      {
        name: 'Reminders',
        columns: [
          { key: 'when', label: 'When', kind: 'date' },
          { key: 'what', label: 'Reminder' },
          { key: 'status', label: 'Status', kind: 'status' },
        ],
        rows: [
          { when: 'Today, 4:00 PM', what: 'Approve EXP-311', status: 'todo' },
          { when: 'Today, 6:30 PM', what: 'Weekly stock count', status: 'todo' },
          { when: 'Tomorrow, 10:00 AM', what: 'Payroll review', status: 'todo' },
          { when: 'Yesterday, 5:00 PM', what: 'Reconcile Tally vouchers', status: 'missed' },
        ],
        footnote: 'Showing 4 of 4 reminders',
      },
    ],
  },

  'hr-payroll': {
    kpis: [
      { label: 'Headcount', value: '24', hint: '22 active · 2 onboarding', tone: 'partial' },
      { label: 'Payroll this month', value: inr(18_60_000), hint: 'processed 28 Dec', tone: 'positive' },
      { label: 'Payslips pending', value: '3', hint: 'awaiting review', tone: 'warning' },
      { label: 'Attendance-linked deductions', value: inr(24_800), hint: '8 employees', tone: 'negative' },
    ],
    sections: [
      {
        name: 'Employees',
        columns: [
          { key: 'id', label: 'Emp ID' },
          { key: 'name', label: 'Name' },
          { key: 'dept', label: 'Department' },
          { key: 'joined', label: 'Joined', kind: 'date' },
          { key: 'status', label: 'Status', kind: 'status' },
        ],
        rows: [
          { id: 'WB-101', name: 'Srishanth Goud', dept: 'Management', joined: '12 Jan 2024', status: 'active' },
          { id: 'WB-102', name: 'Priya Sharma', dept: 'Technical', joined: '03 Mar 2024', status: 'active' },
          { id: 'WB-103', name: 'Ravi Kumar', dept: 'Technical', joined: '21 Jun 2024', status: 'active' },
          { id: 'WB-104', name: 'Sneha Patel', dept: 'Operations', joined: '09 Sep 2025', status: 'inactive' },
        ],
        footnote: 'Showing 4 of 24 employees',
      },
      {
        name: 'Salary',
        columns: [
          { key: 'band', label: 'Band' },
          { key: 'count', label: 'Employees', align: 'right', kind: 'numeric' },
          { key: 'monthly', label: 'Monthly cost', align: 'right', kind: 'numeric' },
        ],
        rows: [
          { band: 'L1 — Associate', count: 8, monthly: inr(3_60_000) },
          { band: 'L2 — Engineer', count: 9, monthly: inr(6_30_000) },
          { band: 'L3 — Senior', count: 5, monthly: inr(5_50_000) },
          { band: 'L4 — Lead', count: 2, monthly: inr(3_20_000) },
        ],
        footnote: 'Showing 4 of 4 salary bands',
      },
      {
        name: 'Payslips',
        columns: [
          { key: 'month', label: 'Month' },
          { key: 'gross', label: 'Gross', align: 'right', kind: 'numeric' },
          { key: 'deductions', label: 'Deductions', align: 'right', kind: 'numeric' },
          { key: 'net', label: 'Net', align: 'right', kind: 'numeric' },
          { key: 'status', label: 'Status', kind: 'status' },
        ],
        rows: [
          { month: 'Nov 2026', gross: inr(18_60_000), deductions: inr(2_15_400), net: inr(16_44_600), status: 'submitted' },
          { month: 'Oct 2026', gross: inr(18_20_000), deductions: inr(2_08_100), net: inr(16_11_900), status: 'submitted' },
          { month: 'Dec 2026', gross: inr(18_60_000), deductions: inr(2_16_000), net: inr(16_44_000), status: 'in_progress' },
        ],
        footnote: 'Showing 3 of 3 months',
      },
    ],
  },

  tally: {
    kpis: [
      { label: 'Ledger accounts', value: '146', hint: '12 groups', tone: 'partial' },
      { label: 'Vouchers this month', value: '312', hint: '9 unreconciled', tone: 'warning' },
      { label: 'Trial balance', value: inr(0), hint: 'balanced', tone: 'positive' },
      { label: 'Unmatched entries', value: '9', hint: 'needs review', tone: 'negative' },
    ],
    sections: [
      {
        name: 'Ledgers',
        columns: [
          { key: 'account', label: 'Account' },
          { key: 'group', label: 'Group' },
          { key: 'debit', label: 'Debit', align: 'right', kind: 'numeric' },
          { key: 'credit', label: 'Credit', align: 'right', kind: 'numeric' },
        ],
        rows: [
          { account: 'HDFC Current A/c', group: 'Bank', debit: inr(12_40_000), credit: inr(9_85_000) },
          { account: 'Office Rent', group: 'Expenses', debit: inr(8_50_000), credit: inr(0) },
          { account: 'Salary Payable', group: 'Liability', debit: inr(0), credit: inr(16_44_000) },
          { account: 'Apex Traders', group: 'Sundry Debtors', debit: inr(1_25_000), credit: inr(40_000) },
        ],
        footnote: 'Showing 4 of 146 ledger accounts',
      },
      {
        name: 'Vouchers',
        columns: [
          { key: 'no', label: 'Voucher' },
          { key: 'date', label: 'Date', kind: 'date' },
          { key: 'type', label: 'Type' },
          { key: 'amount', label: 'Amount', align: 'right', kind: 'numeric' },
          { key: 'status', label: 'Status', kind: 'status' },
        ],
        rows: [
          { no: 'PAY-0881', date: '18 Dec 2026', type: 'Payment', amount: inr(85_000), status: 'submitted' },
          { no: 'REC-0450', date: '17 Dec 2026', type: 'Receipt', amount: inr(1_25_000), status: 'submitted' },
          { no: 'JRN-0233', date: '16 Dec 2026', type: 'Journal', amount: inr(19_200), status: 'late' },
          { no: 'PAY-0880', date: '15 Dec 2026', type: 'Payment', amount: inr(3_08_000), status: 'submitted' },
        ],
        footnote: 'Showing 4 of 312 vouchers',
      },
      {
        name: 'Reconciliation',
        columns: [
          { key: 'bank', label: 'Bank lines' },
          { key: 'matched', label: 'Matched', align: 'right', kind: 'numeric' },
          { key: 'unmatched', label: 'Unmatched', align: 'right', kind: 'numeric' },
          { key: 'status', label: 'Status', kind: 'status' },
        ],
        rows: [
          { bank: 'HDFC Current A/c', matched: 142, unmatched: 6, status: 'in_progress' },
          { bank: 'ICICI Savings A/c', matched: 88, unmatched: 3, status: 'in_progress' },
          { bank: 'Cash on hand', matched: 30, unmatched: 0, status: 'done' },
        ],
        footnote: 'Showing 3 of 3 accounts',
      },
    ],
  },

  'report-cards': {
    kpis: [
      { label: 'Reports generated', value: '24', hint: 'for Nov 2026', tone: 'positive' },
      { label: 'Avg. score', value: '78%', hint: 'across all employees', tone: 'partial' },
      { label: 'Attendance component', value: '92%', hint: 'org-wide', tone: 'positive' },
      { label: 'Below threshold', value: '3', hint: 'need review', tone: 'negative' },
    ],
    sections: [
      {
        name: 'Overview',
        columns: [
          { key: 'period', label: 'Period' },
          { key: 'generated', label: 'Generated', align: 'right', kind: 'numeric' },
          { key: 'avg', label: 'Avg. score', align: 'right', kind: 'numeric' },
          { key: 'status', label: 'Status', kind: 'status' },
        ],
        rows: [
          { period: 'Nov 2026', generated: 24, avg: '78%', status: 'submitted' },
          { period: 'Oct 2026', generated: 23, avg: '75%', status: 'submitted' },
          { period: 'Dec 2026', generated: 0, avg: '—', status: 'in_progress' },
        ],
        footnote: 'Showing 3 of 3 periods',
      },
      {
        name: 'By Employee',
        columns: [
          { key: 'name', label: 'Employee' },
          { key: 'dept', label: 'Department' },
          { key: 'tasks', label: 'Tasks', align: 'right', kind: 'numeric' },
          { key: 'attendance', label: 'Attendance', align: 'right', kind: 'numeric' },
          { key: 'score', label: 'Score', align: 'right', kind: 'numeric' },
        ],
        rows: [
          { name: 'Priya Sharma', dept: 'Technical', tasks: 18, attendance: '96%', score: '88%' },
          { name: 'Ravi Kumar', dept: 'Technical', tasks: 14, attendance: '91%', score: '81%' },
          { name: 'Sneha Patel', dept: 'Operations', tasks: 9, attendance: '78%', score: '64%' },
          { name: 'Arjun Reddy', dept: 'Operations', tasks: 11, attendance: '84%', score: '72%' },
        ],
        footnote: 'Showing 4 of 24 employees',
      },
      {
        name: 'Download',
        columns: [
          { key: 'file', label: 'File' },
          { key: 'format', label: 'Format' },
          { key: 'size', label: 'Size', align: 'right', kind: 'numeric' },
          { key: 'status', label: 'Status', kind: 'status' },
        ],
        rows: [
          { file: 'Report card — Nov 2026', format: 'PDF bundle', size: '4.2 MB', status: 'submitted' },
          { file: 'Report card data — Nov 2026', format: 'CSV', size: '128 KB', status: 'submitted' },
          { file: 'Report card — Dec 2026', format: 'PDF bundle', size: '—', status: 'not_submitted' },
        ],
        footnote: 'Showing 3 of 3 files',
      },
    ],
  },

  concerns: {
    kpis: [
      { label: 'Open', value: '6', hint: '2 high severity', tone: 'negative' },
      { label: 'Resolved this month', value: '14', hint: 'avg 2.1 days', tone: 'positive' },
      { label: 'Awaiting reply', value: '3', hint: 'from employee', tone: 'warning' },
      { label: 'Escalated', value: '1', hint: 'to management', tone: 'partial' },
    ],
    sections: [
      {
        name: 'Open',
        columns: [
          { key: 'id', label: 'ID' },
          { key: 'subject', label: 'Subject' },
          { key: 'raised_by', label: 'Raised by' },
          { key: 'severity', label: 'Severity', kind: 'status' },
          { key: 'status', label: 'Status', kind: 'status' },
        ],
        rows: [
          { id: 'CON-052', subject: 'Laptop fan noise from cabin desk 4', raised_by: 'Sneha Patel', severity: 'high', status: 'in_progress' },
          { id: 'CON-051', subject: 'Payroll deduction not reflected', raised_by: 'Ravi Kumar', severity: 'urgent', status: 'blocked' },
          { id: 'CON-050', subject: 'Need second monitor for reports', raised_by: 'Priya Sharma', severity: 'medium', status: 'todo' },
          { id: 'CON-049', subject: 'Meeting room booking clash', raised_by: 'Arjun Reddy', severity: 'low', status: 'todo' },
        ],
        footnote: 'Showing 4 of 6 open concerns',
      },
      {
        name: 'Resolved',
        columns: [
          { key: 'id', label: 'ID' },
          { key: 'subject', label: 'Subject' },
          { key: 'raised_by', label: 'Raised by' },
          { key: 'closed', label: 'Closed', kind: 'date' },
          { key: 'status', label: 'Status', kind: 'status' },
        ],
        rows: [
          { id: 'CON-048', subject: 'AC not cooling in cabin 3', raised_by: 'Sneha Patel', closed: '16 Dec 2026', status: 'done' },
          { id: 'CON-047', subject: 'Access card not working', raised_by: 'Ravi Kumar', closed: '12 Dec 2026', status: 'done' },
          { id: 'CON-046', subject: 'Reimbursement delay for Nov', raised_by: 'Priya Sharma', closed: '09 Dec 2026', status: 'done' },
        ],
        footnote: 'Showing 3 of 14 resolved concerns',
      },
    ],
  },

  inventory: {
    kpis: [
      { label: 'Items tracked', value: '184', hint: 'across 6 categories', tone: 'partial' },
      { label: 'Low stock', value: '9', hint: 'below reorder level', tone: 'warning' },
      { label: 'Out of stock', value: '2', hint: 'needs purchase order', tone: 'negative' },
      { label: 'Stock value', value: inr(7_42_000), hint: 'as of today', tone: 'positive' },
    ],
    sections: [
      {
        name: 'Items',
        columns: [
          { key: 'sku', label: 'SKU' },
          { key: 'item', label: 'Item' },
          { key: 'category', label: 'Category' },
          { key: 'qty', label: 'Qty', align: 'right', kind: 'numeric' },
          { key: 'status', label: 'Status', kind: 'status' },
        ],
        rows: [
          { sku: 'INV-1001', item: 'A4 paper ream', category: 'Stationery', qty: 120, status: 'done' },
          { sku: 'INV-1002', item: 'Toner cartridge', category: 'Printer', qty: 4, status: 'late' },
          { sku: 'INV-1003', item: 'Laptop charger 65W', category: 'IT', qty: 0, status: 'absent' },
          { sku: 'INV-1004', item: 'First-aid refill', category: 'Safety', qty: 18, status: 'done' },
        ],
        footnote: 'Showing 4 of 184 items',
      },
      {
        name: 'Low Stock',
        columns: [
          { key: 'sku', label: 'SKU' },
          { key: 'item', label: 'Item' },
          { key: 'qty', label: 'On hand', align: 'right', kind: 'numeric' },
          { key: 'reorder', label: 'Reorder at', align: 'right', kind: 'numeric' },
        ],
        rows: [
          { sku: 'INV-1002', item: 'Toner cartridge', qty: 4, reorder: 10 },
          { sku: 'INV-1010', item: 'Whiteboard markers', qty: 3, reorder: 12 },
          { sku: 'INV-1017', item: 'ID card blanks', qty: 5, reorder: 20 },
        ],
        footnote: 'Showing 3 of 9 low-stock items',
      },
      {
        name: 'Movements',
        columns: [
          { key: 'date', label: 'Date', kind: 'date' },
          { key: 'item', label: 'Item' },
          { key: 'type', label: 'Type' },
          { key: 'qty', label: 'Qty', align: 'right', kind: 'numeric' },
          { key: 'by', label: 'By' },
        ],
        rows: [
          { date: '18 Dec 2026', item: 'A4 paper ream', type: 'Issued', qty: -10, by: 'Ravi Kumar' },
          { date: '17 Dec 2026', item: 'Toner cartridge', type: 'Received', qty: 6, by: 'Priya Sharma' },
          { date: '16 Dec 2026', item: 'Laptop charger 65W', type: 'Issued', qty: -2, by: 'Arjun Reddy' },
        ],
        footnote: 'Showing 3 of 42 movements',
      },
    ],
  },

  'gate-pass': {
    kpis: [
      { label: 'Pending approval', value: '5', hint: '2 outbound · 3 inbound', tone: 'warning' },
      { label: 'Approved today', value: '8', hint: 'all returned on time', tone: 'positive' },
      { label: 'Overdue returns', value: '1', hint: 'pass GP-1187', tone: 'negative' },
      { label: 'This month', value: '96', hint: 'passes raised', tone: 'partial' },
    ],
    sections: [
      {
        name: 'Requests',
        columns: [
          { key: 'no', label: 'Pass' },
          { key: 'item', label: 'Material' },
          { key: 'type', label: 'Type' },
          { key: 'by', label: 'Requested by' },
          { key: 'status', label: 'Status', kind: 'status' },
        ],
        rows: [
          { no: 'GP-1192', item: 'Laptop + charger', type: 'Outward', by: 'Ravi Kumar', status: 'in_progress' },
          { no: 'GP-1191', item: 'Printer toner (6)', type: 'Inward', by: 'Priya Sharma', status: 'in_progress' },
          { no: 'GP-1187', item: 'Projector', type: 'Outward', by: 'Arjun Reddy', status: 'overdue' },
          { no: 'GP-1186', item: 'Courier sample box', type: 'Inward', by: 'Sneha Patel', status: 'submitted' },
        ],
        footnote: 'Showing 4 of 12 requests',
      },
      {
        name: 'Approvals',
        columns: [
          { key: 'no', label: 'Pass' },
          { key: 'item', label: 'Material' },
          { key: 'requested', label: 'Requested', kind: 'date' },
          { key: 'approver', label: 'Approver' },
          { key: 'status', label: 'Status', kind: 'status' },
        ],
        rows: [
          { no: 'GP-1192', item: 'Laptop + charger', requested: '19 Dec 2026', approver: 'Srishanth', status: 'in_progress' },
          { no: 'GP-1191', item: 'Printer toner (6)', requested: '19 Dec 2026', approver: 'Srishanth', status: 'in_progress' },
          { no: 'GP-1189', item: 'Old office chairs (2)', requested: '18 Dec 2026', approver: 'Priya Sharma', status: 'blocked' },
        ],
        footnote: 'Showing 3 of 5 awaiting approval',
      },
      {
        name: 'History',
        columns: [
          { key: 'no', label: 'Pass' },
          { key: 'item', label: 'Material' },
          { key: 'date', label: 'Date', kind: 'date' },
          { key: 'status', label: 'Status', kind: 'status' },
        ],
        rows: [
          { no: 'GP-1185', item: 'Stationery refill', date: '18 Dec 2026', status: 'submitted' },
          { no: 'GP-1184', item: 'Server RAM (2)', date: '17 Dec 2026', status: 'submitted' },
          { no: 'GP-1183', item: 'Client documents', date: '17 Dec 2026', status: 'submitted' },
        ],
        footnote: 'Showing 3 of 84 closed passes',
      },
    ],
  },
}

/** Preview content for a module, or undefined when none is defined. */
export function getModulePreview(slug: string): ModulePreview | undefined {
  return MODULE_PREVIEWS[slug]
}
