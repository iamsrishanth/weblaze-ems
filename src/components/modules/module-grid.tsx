import Link from 'next/link'

import { MODULE_GROUP_LABELS, modulesInGroup } from '@/lib/modules'
import { ModuleCard } from '@/components/modules/module-card'

/**
 * Dashboard module grid — every module the current role can open, grouped
 * into Work and Employee Records. Reads the registry only; the tiles for
 * UI-only modules lead to their preview screens.
 */
export function ModuleGrid({ isAdmin }: { isAdmin: boolean }) {
  const groups = (['work', 'employee_records'] as const)
    .map((group) => ({
      group,
      modules: modulesInGroup(group, isAdmin),
    }))
    .filter((g) => g.modules.length > 0)

  return (
    <section className="space-y-3">
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        Modules
      </h2>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {groups.map(({ group, modules }) => (
          <div
            key={group}
            className="rounded-xl bg-card p-4 ring-1 ring-foreground/10"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                {MODULE_GROUP_LABELS[group]}
              </p>
              <Link
                href="/dashboard"
                className="text-[11px] text-muted-foreground hover:text-foreground"
                aria-hidden="true"
                tabIndex={-1}
              >
                {modules.length} modules
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {modules.map((m) => (
                <ModuleCard key={m.slug} module={m} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
