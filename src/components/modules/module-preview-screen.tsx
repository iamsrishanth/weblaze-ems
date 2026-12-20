'use client'

import { useState } from 'react'
import { InfoIcon, PlusIcon } from 'lucide-react'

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
import { cn } from '@/lib/utils'
import { moduleIcon, type ModuleMeta } from '@/lib/modules'
import type {
  ModulePreview,
  PreviewColumn,
  PreviewRow,
} from '@/lib/module-previews'

/**
 * Generic preview screen for a UI-only module.
 *
 * Renders the module's header, KPIs and section tabs from the registry +
 * sample data. Deliberately performs no data access: there are no server
 * actions, no Supabase client and no queries in this file.
 */
export function ModulePreviewScreen({
  module,
  preview,
}: {
  module: ModuleMeta
  preview: ModulePreview
}) {
  const Icon = moduleIcon(module.slug)
  const firstSection = preview.sections[0]?.name ?? ''
  const [section, setSection] = useState(firstSection)

  return (
    <div className="space-y-6">
      <PageHeader
        title={module.title}
        description={module.description}
        actions={
          <Button size="sm" disabled title="Not available in preview">
            <PlusIcon className="size-3.5" />
            New
          </Button>
        }
      />

      {/* Preview notice */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-xl border border-status-partial/25 bg-status-partial/10 px-4 py-3 text-sm text-muted-foreground"
      >
        <InfoIcon className="mt-0.5 size-4 shrink-0 text-status-partial" />
        <p className="leading-relaxed">
          <span className="font-medium text-foreground">Preview.</span>{' '}
          This module is UI-only for now — it shows sample data and does not
          read from or write to the database. Actions are disabled until the
          module is connected.
        </p>
      </div>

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

        {preview.sections.map((s) => (
          <TabsContent key={s.name} value={s.name} className="mt-2">
            {s.rows.length === 0 ? (
              <div className="rounded-xl bg-card ring-1 ring-foreground/10">
                <EmptyState
                  icon={Icon}
                  title={`No ${s.name.toLowerCase()} yet`}
                  description="Rows will appear here once the module is connected."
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
                          className={cn(
                            'px-4',
                            c.align === 'right' && 'text-right'
                          )}
                        >
                          {c.label}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {s.rows.map((row, i) => (
                      <TableRow key={i}>
                        {s.columns.map((c) => (
                          <TableCell
                            key={c.key}
                            className={cn('px-4 py-3', cellClass(c))}
                          >
                            <Cell column={c} row={row} />
                          </TableCell>
                        ))}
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
        ))}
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
    return (
      <span className="numeric text-foreground">{String(value)}</span>
    )
  }

  if (column.kind === 'date') {
    return <span className="numeric text-muted-foreground">{String(value)}</span>
  }

  return <span className="text-foreground">{String(value)}</span>
}
