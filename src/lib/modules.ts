import type { LucideIcon } from 'lucide-react'
import {
  WalletIcon,
  ReceiptIcon,
  NotebookPenIcon,
  UsersRoundIcon,
  CalculatorIcon,
  GraduationCapIcon,
  MessageSquareWarningIcon,
  DoorOpenIcon,
  ClockIcon,
  PackageIcon,
  LayoutGridIcon,
} from 'lucide-react'

// ============================================================================
// Module registry
//
// One entry per business module surfaced in the EMS shell. The entries drive
// the sidebar, the command palette, the dashboard module grid and the generic
// /modules/[slug] screen, so a module is added in exactly one place.
//
// `preview: true` means the module ships as UI only: its screen renders on
// representative sample data and performs no reads or writes against the
// database. Flip it to false (and give the screen real queries) when the
// module gets its backing tables.
// ============================================================================

export type ModuleGroup = 'work' | 'employee_records'

export const MODULE_GROUP_LABELS: Record<ModuleGroup, string> = {
  work: 'Work',
  employee_records: 'Employee Records',
}

export interface ModuleMeta {
  /** URL segment under /modules, also the registry key. */
  slug: string
  title: string
  /** One-line explanation shown under the page title and on cards. */
  description: string
  group: ModuleGroup
  /** Who can open the module: admins only, or everyone. */
  roles: 'admin' | 'all'
  /** Section links on the module screen. First item is the default tab. */
  sections: string[]
  /**
   * UI-only preview: renders sample data and never touches the database.
   * Modules that are already fully built live at their own routes with
   * preview disabled.
   */
  preview: boolean
  /** Existing route for a module that is already fully built. */
  href?: string
}

export const MODULES: ModuleMeta[] = [
  // ---- Work (existing, fully built) ----
  {
    slug: 'attendance',
    title: 'Attendance',
    description: 'Daily check-in / check-out, team view and history.',
    group: 'work',
    roles: 'all',
    sections: [],
    preview: false,
    href: '/attendance',
  },
  {
    slug: 'tasks',
    title: 'Tasks',
    description: 'Task assignment and status tracking across the team.',
    group: 'work',
    roles: 'all',
    sections: [],
    preview: false,
    href: '/tasks',
  },
  {
    slug: 'reports',
    title: 'Reports',
    description: 'End-of-day reports, weekly rollups and compliance.',
    group: 'work',
    roles: 'all',
    sections: [],
    preview: false,
    href: '/reports',
  },

  // ---- Work (new, UI preview) ----
  {
    slug: 'inventory',
    title: 'Inventory',
    description: 'Stock on hand, low-stock items and stock movement.',
    group: 'work',
    roles: 'admin',
    sections: ['Items', 'Low Stock', 'Movements'],
    preview: false,
  },
  {
    slug: 'gate-pass',
    title: 'Gate Pass',
    description: 'Material in/out requests and their approval status.',
    group: 'work',
    roles: 'admin',
    sections: ['Requests', 'Approvals', 'History'],
    preview: false,
  },

  // ---- Employee Records (new, UI preview) ----
  {
    slug: 'finance',
    title: 'Finance',
    description: 'Ledger, budgets and cash-flow overview.',
    group: 'employee_records',
    roles: 'admin',
    sections: ['Overview', 'Transactions', 'Budgets'],
    preview: false,
  },
  {
    slug: 'expenses',
    title: 'Expenses',
    description: 'Expense claims, receipts and reimbursement status.',
    group: 'employee_records',
    roles: 'admin',
    sections: ['Claims', 'Approvals', 'Categories'],
    preview: false,
  },
  {
    slug: 'diary',
    title: 'Diary',
    description: 'Shared notes, reminders and follow-ups.',
    group: 'employee_records',
    roles: 'all',
    sections: ['Notes', 'Reminders'],
    preview: false,
  },
  {
    slug: 'hr-payroll',
    title: 'HR / Payroll',
    description: 'Employee records, salary structure and payslips.',
    group: 'employee_records',
    roles: 'admin',
    sections: ['Employees', 'Salary', 'Payslips'],
    preview: false,
  },
  {
    slug: 'tally',
    title: 'Tally',
    description: 'Ledger accounts, vouchers and reconciliation.',
    group: 'employee_records',
    roles: 'admin',
    sections: ['Ledgers', 'Vouchers', 'Reconciliation'],
    preview: false,
  },
  {
    slug: 'report-cards',
    title: 'Report Cards',
    description: 'Performance summaries per employee over a period.',
    group: 'employee_records',
    roles: 'admin',
    sections: ['Overview', 'By Employee', 'Download'],
    preview: false,
  },
  {
    slug: 'concerns',
    title: 'Concerns',
    description: 'Issues raised by staff and their resolution status.',
    group: 'employee_records',
    roles: 'all',
    sections: ['Open', 'Resolved'],
    preview: false,
  },
]

/** Lookup by slug (used by the generic module route). */
export function getModule(slug: string): ModuleMeta | undefined {
  return MODULES.find((m) => m.slug === slug)
}

/** Modules visible to an admin or a regular employee, in registry order. */
export function modulesForRole(isAdmin: boolean): ModuleMeta[] {
  return MODULES.filter((m) => isAdmin || m.roles === 'all')
}

/** Modules of one group visible to the given role. */
export function modulesInGroup(group: ModuleGroup, isAdmin: boolean): ModuleMeta[] {
  return modulesForRole(isAdmin).filter((m) => m.group === group)
}

/** Where a module link points: its own route when built, else the preview. */
export function moduleHref(m: ModuleMeta): string {
  return m.href ?? `/modules/${m.slug}`
}

// ----------------------------------------------------------------------------
// Icons
//
// Kept out of MODULES on purpose: MODULES crosses the server -> client
// boundary, and a component (function) is not serializable. Client components
// look their icon up here instead, from a plain slug string.
// ----------------------------------------------------------------------------

export const MODULE_ICONS: Record<string, LucideIcon> = {
  attendance: ClockIcon,
  tasks: NotebookPenIcon,
  reports: ReceiptIcon,
  inventory: PackageIcon,
  'gate-pass': DoorOpenIcon,
  finance: WalletIcon,
  expenses: ReceiptIcon,
  diary: NotebookPenIcon,
  'hr-payroll': UsersRoundIcon,
  tally: CalculatorIcon,
  'report-cards': GraduationCapIcon,
  concerns: MessageSquareWarningIcon,
}

/** Icon for a module slug, falling back to a neutral glyph. */
export function moduleIcon(slug: string): LucideIcon {
  return MODULE_ICONS[slug] ?? LayoutGridIcon
}
