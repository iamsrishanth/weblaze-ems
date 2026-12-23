import { z } from 'zod'

// ============================================================================
// Module entity registry
//
// One definition per creatable business record. It drives, from a single
// place: the server-action validation (zod), the insert payload mapping and
// the form UI. Adding a field here makes it appear in the form and be
// validated on the server.
//
// This is shared between server code and the client form, so it must stay
// free of server-only imports.
// ============================================================================

export type FieldKind =
  | 'text'
  | 'textarea'
  | 'number'
  | 'date'
  | 'month'
  | 'select'
  | 'user'
  | 'ref'
  | 'boolean'

export interface ModuleField {
  name: string
  label: string
  kind: FieldKind
  required?: boolean
  /** Static choices for `select`. */
  options?: { value: string; label: string }[]
  /** For `ref`: which table to list. */
  refTable?: string
  /** For `ref`: human label column on that table. */
  refLabelColumn?: string
  placeholder?: string
  /** Value used when the form opens. */
  defaultValue?: string | number | boolean
  help?: string
}

export interface ModuleEntity {
  /** Stable key used by the client and in action payloads. */
  key: string
  /** Backing table (public schema). */
  table: string
  label: string
  /** Module slug this entity belongs to. */
  module: string
  /** Creating / editing requires admin (RLS enforces the same rule). */
  adminOnly: boolean
  fields: ModuleField[]
  /** Column holding the workflow status, if the table has one. */
  statusColumn?: string
  /** Column that auto-numbers a human reference (e.g. EXP-312). */
  autoRef?: { column: string; prefix: string }
  /** Column filled with the acting user's id on insert. */
  ownerColumn?: string
}

export const RECORD_STATUSES = [
  'todo',
  'in_progress',
  'blocked',
  'submitted',
  'late',
  'done',
  'missed',
] as const

export const STATUS_LABELS: Record<string, string> = {
  todo: 'To do',
  in_progress: 'In progress',
  blocked: 'Blocked',
  submitted: 'Submitted',
  late: 'Late',
  done: 'Done',
  missed: 'Missed',
}

/** Tables with a DELETE policy for authenticated users (see migrations 013). */
export const DELETABLE_TABLES = new Set([
  'finance_account',
  'finance_transaction',
  'finance_budget',
  'tally_ledger',
  'tally_voucher',
  'payroll_record',
  'report_card',
  'inventory_item',
  'inventory_movement',
  'gate_pass',
  'expense_claim',
  'diary_note',
])

const statusField = (values: readonly string[] = RECORD_STATUSES): ModuleField => ({
  name: 'status',
  label: 'Status',
  kind: 'select',
  options: values.map((v) => ({ value: v, label: STATUS_LABELS[v] ?? v })),
})

export const MODULE_ENTITIES: ModuleEntity[] = [
  // ---------------------------------------------------------------- finance
  {
    key: 'finance_transaction',
    table: 'finance_transaction',
    label: 'Transaction',
    module: 'finance',
    adminOnly: true,
    statusColumn: 'status',
    fields: [
      { name: 'account_id', label: 'Account', kind: 'ref', refTable: 'finance_account', refLabelColumn: 'name', required: true },
      { name: 'txn_date', label: 'Date', kind: 'date', required: true },
      { name: 'reference', label: 'Reference', kind: 'text', required: true, placeholder: 'FIN-2042' },
      { name: 'party', label: 'Party', kind: 'text', required: true },
      { name: 'amount', label: 'Amount (₹)', kind: 'number', required: true },
      {
        name: 'direction',
        label: 'Direction',
        kind: 'select',
        required: true,
        defaultValue: 'outflow',
        options: [
          { value: 'inflow', label: 'Inflow' },
          { value: 'outflow', label: 'Outflow' },
        ],
      },
      statusField(),
      { name: 'notes', label: 'Notes', kind: 'textarea' },
    ],
  },

  // --------------------------------------------------------------- expenses
  {
    key: 'expense_claim',
    table: 'expense_claim',
    label: 'Expense claim',
    module: 'expenses',
    adminOnly: false,
    statusColumn: 'status',
    ownerColumn: 'employee_id',
    autoRef: { column: 'claim_no', prefix: 'EXP' },
    fields: [
      { name: 'category', label: 'Category', kind: 'text', required: true, placeholder: 'Travel' },
      { name: 'amount', label: 'Amount (₹)', kind: 'number', required: true },
      { name: 'claim_date', label: 'Date', kind: 'date', required: true },
      statusField(['submitted', 'in_progress', 'blocked', 'done', 'missed']),
      { name: 'notes', label: 'Notes', kind: 'textarea' },
    ],
  },

  // ------------------------------------------------------------------ diary
  {
    key: 'diary_note',
    table: 'diary_note',
    label: 'Diary note',
    module: 'diary',
    adminOnly: false,
    statusColumn: 'status',
    ownerColumn: 'owner_id',
    fields: [
      { name: 'title', label: 'Title', kind: 'text', required: true },
      { name: 'body', label: 'Details', kind: 'textarea' },
      { name: 'shared', label: 'Share with team', kind: 'boolean', defaultValue: false },
      statusField(['todo', 'in_progress', 'blocked', 'done']),
    ],
  },

  // ------------------------------------------------------------- hr-payroll
  {
    key: 'payroll_record',
    table: 'payroll_record',
    label: 'Payslip',
    module: 'hr-payroll',
    adminOnly: true,
    statusColumn: 'status',
    fields: [
      { name: 'employee_id', label: 'Employee', kind: 'user', required: true },
      { name: 'period_month', label: 'Period', kind: 'month', required: true },
      { name: 'gross', label: 'Gross (₹)', kind: 'number', required: true },
      { name: 'deductions', label: 'Deductions (₹)', kind: 'number', required: true, defaultValue: 0 },
      statusField(['in_progress', 'submitted', 'done']),
    ],
  },

  // ------------------------------------------------------------------ tally
  {
    key: 'tally_voucher',
    table: 'tally_voucher',
    label: 'Voucher',
    module: 'tally',
    adminOnly: true,
    statusColumn: 'status',
    autoRef: { column: 'voucher_no', prefix: 'VCH' },
    fields: [
      { name: 'voucher_date', label: 'Date', kind: 'date', required: true },
      {
        name: 'voucher_type',
        label: 'Type',
        kind: 'select',
        required: true,
        defaultValue: 'Payment',
        options: [
          { value: 'Payment', label: 'Payment' },
          { value: 'Receipt', label: 'Receipt' },
          { value: 'Journal', label: 'Journal' },
        ],
      },
      { name: 'ledger_id', label: 'Ledger', kind: 'ref', refTable: 'tally_ledger', refLabelColumn: 'account', required: true },
      { name: 'amount', label: 'Amount (₹)', kind: 'number', required: true },
      statusField(['submitted', 'in_progress', 'late', 'done']),
    ],
  },

  // ----------------------------------------------------------- report-cards
  {
    key: 'report_card',
    table: 'report_card',
    label: 'Report card',
    module: 'report-cards',
    adminOnly: true,
    statusColumn: 'status',
    fields: [
      { name: 'employee_id', label: 'Employee', kind: 'user', required: true },
      { name: 'period_month', label: 'Period', kind: 'month', required: true },
      { name: 'tasks_done', label: 'Tasks done', kind: 'number', required: true, defaultValue: 0 },
      { name: 'attendance_pct', label: 'Attendance %', kind: 'number', required: true, defaultValue: 0 },
      { name: 'score', label: 'Score', kind: 'number', required: true, defaultValue: 0 },
      statusField(['in_progress', 'submitted']),
    ],
  },

  // --------------------------------------------------------------- concerns
  {
    key: 'concern',
    table: 'concern',
    label: 'Concern',
    module: 'concerns',
    adminOnly: false,
    statusColumn: 'status',
    ownerColumn: 'raised_by',
    fields: [
      { name: 'subject', label: 'Subject', kind: 'text', required: true },
      { name: 'details', label: 'Details', kind: 'textarea' },
      {
        name: 'severity',
        label: 'Severity',
        kind: 'select',
        required: true,
        defaultValue: 'medium',
        options: [
          { value: 'low', label: 'Low' },
          { value: 'medium', label: 'Medium' },
          { value: 'high', label: 'High' },
          { value: 'urgent', label: 'Urgent' },
        ],
      },
      statusField(['todo', 'in_progress', 'blocked', 'done']),
    ],
  },

  // -------------------------------------------------------------- gate-pass
  {
    key: 'gate_pass',
    table: 'gate_pass',
    label: 'Gate pass',
    module: 'gate-pass',
    adminOnly: false,
    statusColumn: 'status',
    ownerColumn: 'requested_by',
    autoRef: { column: 'pass_no', prefix: 'GP' },
    fields: [
      { name: 'material', label: 'Material', kind: 'text', required: true },
      {
        name: 'pass_type',
        label: 'Type',
        kind: 'select',
        required: true,
        defaultValue: 'inward',
        options: [
          { value: 'inward', label: 'Inward' },
          { value: 'outward', label: 'Outward' },
        ],
      },
      { name: 'due_at', label: 'Due by', kind: 'date' },
      statusField(['submitted', 'in_progress', 'late', 'done']),
    ],
  },

  // --------------------------------------------------------------- inventory
  {
    key: 'inventory_item',
    table: 'inventory_item',
    label: 'Inventory item',
    module: 'inventory',
    adminOnly: true,
    fields: [
      { name: 'sku', label: 'SKU', kind: 'text', required: true, placeholder: 'INV-1020' },
      { name: 'name', label: 'Item name', kind: 'text', required: true },
      { name: 'category', label: 'Category', kind: 'text', required: true },
      { name: 'quantity', label: 'Quantity', kind: 'number', required: true, defaultValue: 0 },
      { name: 'reorder_level', label: 'Reorder at', kind: 'number', required: true, defaultValue: 0 },
      { name: 'unit_price', label: 'Unit price (₹)', kind: 'number', required: true, defaultValue: 0 },
    ],
  },
]

export function getEntity(key: string): ModuleEntity | undefined {
  return MODULE_ENTITIES.find((e) => e.key === key)
}

export function entitiesForModule(slug: string): ModuleEntity[] {
  return MODULE_ENTITIES.filter((e) => e.module === slug)
}

/** Primary creatable entity for a module (first in the registry). */
export function primaryEntity(slug: string): ModuleEntity | undefined {
  return entitiesForModule(slug)[0]
}

// ---------------------------------------------------------------------------
// Validation: one zod schema per entity, built from its field definitions
// ---------------------------------------------------------------------------

function fieldSchema(f: ModuleField): z.ZodTypeAny {
  switch (f.kind) {
    case 'number': {
      const n = z.coerce.number().min(0, `${f.label} must be zero or more`)
      return f.required ? n : n.optional()
    }
    case 'boolean':
      return z.boolean().optional()
    case 'select': {
      const values = (f.options ?? []).map((o) => o.value) as [string, ...string[]]
      const s = values.length > 0 ? z.enum(values) : z.string()
      // An untouched optional select submits '' from the form; treat that as
      // "not set" instead of failing the enum check.
      return f.required ? s : z.union([s, z.literal('')]).optional()
    }
    case 'user':
    case 'ref':
      return z.string().uuid(`Select a ${f.label.toLowerCase()}`)
    case 'date':
      return z.string().regex(/^\d{4}-\d{2}-\d{2}$/, `${f.label} must be a date`)
    case 'month':
      return z.string().regex(/^\d{4}-\d{2}$/, `${f.label} must be a month`)
    default: {
      const s = z.string().trim().max(2000)
      return f.required ? s.min(1, `${f.label} is required`) : s.optional()
    }
  }
}

export function schemaForEntity(entity: ModuleEntity) {
  const shape: Record<string, z.ZodTypeAny> = {}
  for (const f of entity.fields) shape[f.name] = fieldSchema(f)
  return z.object(shape)
}
