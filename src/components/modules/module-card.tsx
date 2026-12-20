import type { ModuleMeta } from '@/lib/modules'
import { moduleHref, moduleIcon } from '@/lib/modules'

/**
 * One module tile in the dashboard grid: icon, title, one-line
 * description, and a small preview marker for UI-only modules.
 */
export function ModuleCard({ module }: { module: ModuleMeta }) {
  const Icon = moduleIcon(module.slug)
  return (
    <a
      href={moduleHref(module)}
      className="group flex items-start gap-3 rounded-xl bg-card px-4 py-3.5 ring-1 ring-foreground/10 transition-colors duration-150 hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring/70 focus-visible:outline-none"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/50 text-muted-foreground transition-colors duration-150 group-hover:text-foreground">
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-medium text-foreground">
            {module.title}
          </span>
          {module.preview ? (
            <span className="shrink-0 rounded border border-border/60 bg-muted/40 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              Preview
            </span>
          ) : null}
        </span>
        <span className="mt-0.5 block truncate text-xs text-muted-foreground">
          {module.description}
        </span>
      </span>
    </a>
  )
}
