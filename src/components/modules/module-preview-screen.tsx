'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { MoreHorizontalIcon, Trash2Icon } from 'lucide-react'

import { PageHeader } from '@/components/page-header'
import { StatCard } from '@/components/stat-card'
import { StatusPill, toneText } from '@/components/status'
import { EmptyState } from '@/components/states'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { moduleIcon, type ModuleMeta } from '@/lib/modules'
import type {
  ModulePreview,
  PreviewColumn,
  PreviewRow,
} from '@/lib/module-previews'
import {
  primaryEntity,
  STATUS_LABELS,
  type ModuleEntity,
} from '@/lib/module-entities'
import {
  deleteModuleRecord,
  updateModuleRecordStatus,
} from '@/app/(app)/modules/actions'
import { DELETABLE_TABLES } from '@/lib/module-entities'
import { ModuleCreateDialog } from '@/components/modules/module-create-dialog'
import { RECORD_STATUSES } from '@/lib/module-entities'

/**
 * Generic module screen.
 *
 * Renders the module's header, KPIs and section tabs from the registry and
 * the live data returned by getModuleData(). When the module has a creatable
 * entity (src/lib/module-entities.ts) the header gets a create dialog and
 * rows carrying a record id get status-change / delete actions; RLS decides
 * what each user may actually change.
 */
export function ModulePreviewScreen({
  module,
  preview,
  canWrite,
}: {
  module: ModuleMeta
  preview: ModulePreview
  canWrite: boolean
}) {
  const Icon = moduleIcon(module.slug)
  const firstSection = preview.sections[0]?.name ?? ''
  const [section, setSection] = useState(firstSection)
  const entity = canWrite ? primaryEntity(module.slug) : undefined

  return (
    <div className="space-y-6">
      <PageHeader
        title={module.title}
        description={module.description}
        actions={
          entity ? (
            <ModuleCreateDialog entity={entity} />
          ) : (
            <Button size="sm" disabled title="You do not have permission to create records here">
              New
            </Button>
          )
        }
      />

      {/* KPIs */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {preview.kpis.map((kpi) => (
          <StatCard
            key={kpi.label}
            label={kpi.label}
            icon={Icon}
            value={kpi.value}
            valueClassName={kpi.tone ? toneText(kpi.tone) : undefined}
            hint={kpi.hint}
          />
        ))}
      </section>

      {/* Sections */}
      <Tabs value={section} onValueChange={setSection}>
        <TabsList variant="line" className="w-full justify-start overflow-x-auto">
          {preview.sections.map((s) => (
            <TabsTrigger key={s.name} value={s.name}>
              {s.name}
            </TabsTrigger>
          ))}
        </TabsList>

        {preview.sections.map((s) => {
          const hasActions = s.rows.some((r) => r.__id)
          return (
            <TabsContent key={s.name} value={s.name} className="mt-2">
              {s.rows.length === 0 ? (
                <div className="rounded-xl bg-card ring-1 ring-foreground/10">
                  <EmptyState
                    icon={Icon}
                    title={`No ${s.name.toLowerCase()} yet`}
                    description="Records you add will appear here."
                  />
                </div>
              ) : (
                <div className="rounded-xl bg-card ring-1 ring-foreground/10">
                  <Table containerClassName="rounded-xl">
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        {s.columns.map((c) => (
                          <TableHead
                            key={c.key}
                            className={cn('px-4', c.align === 'right' && 'text-right')}
                          >
                            {c.label}
                          </TableHead>
                        ))}
                        {hasActions && <TableHead className="w-10 px-2" />}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {s.rows.map((row, i) => (
                        <TableRow key={i}>
                          {s.columns.map((c) => (
                            <TableCell key={c.key} className={cn('px-4 py-3', cellClass(c))}>
                              <Cell column={c} row={row} />
                            </TableCell>
                          ))}
                          {hasActions && (
                            <TableCell className="px-2 py-3">
                              {row.__id && entity ? (
                                <RowActions entity={entity} id={String(row.__id)} status={String(row.status ?? '')} />
                              ) : null}
                            </TableCell>
                          )}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <p className="border-t border-border/60 px-4 py-2.5 text-xs text-muted-foreground">
                    {s.footnote}
                  </p>
                </div>
              )}
            </TabsContent>
          )
        })}
      </Tabs>
    </div>
  )
}

function cellClass(column: PreviewColumn): string | undefined {
  if (column.align === 'right') return 'text-right'
  return undefined
}

function Cell({ column, row }: { column: PreviewColumn; row: PreviewRow }) {
  const value = row[column.key]

  if (column.kind === 'status') {
    return <StatusPill status={String(value)} />
  }

  if (column.kind === 'numeric' || column.align === 'right') {
    return <span className="numeric text-foreground">{String(value)}</span>
  }

  if (column.kind === 'date') {
    return <span className="numeric text-muted-foreground">{String(value)}</span>
  }

  return <span className="text-foreground">{String(value)}</span>
}

// ---------------------------------------------------------------------------
// Row actions: change status / delete, both RLS-checked server-side
// ---------------------------------------------------------------------------

function RowActions({
  entity,
  id,
  status,
}: {
  entity: ModuleEntity
  id: string
  status: string
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function setStatus(next: string) {
    startTransition(async () => {
      const res = await updateModuleRecordStatus(entity.key, { id, status: next })
      if (res.success) {
        toast.success(`Marked ${STATUS_LABELS[next] ?? next}`)
        router.refresh()
      } else {
        toast.error(res.error || 'Failed to update status')
      }
    })
  }

  function remove() {
    startTransition(async () => {
      const res = await deleteModuleRecord(entity.key, { id })
      if (res.success) {
        toast.success(`${entity.label} deleted`)
        router.refresh()
      } else {
        toast.error(res.error || 'Failed to delete record')
      }
    })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon-sm" disabled={pending} title="Record actions">
            <MoreHorizontalIcon className="size-4" />
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuLabel>Change status</DropdownMenuLabel>
        {RECORD_STATUSES.filter((s) => s !== status).map((s) => (
          <DropdownMenuItem key={s} onClick={() => setStatus(s)}>
            {STATUS_LABELS[s]}
          </DropdownMenuItem>
        ))}
        {DELETABLE_TABLES.has(entity.table) && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={remove}>
              <Trash2Icon className="size-3.5" />
              Delete
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
