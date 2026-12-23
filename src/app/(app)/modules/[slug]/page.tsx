import { notFound, redirect } from 'next/navigation'

import { loadAuthContext } from '@/lib/auth/require-role'
import { getModule } from '@/lib/modules'
import { entitiesForModule } from '@/lib/module-entities'
import { getModuleData } from '@/lib/module-data'
import { ModulePreviewScreen } from '@/components/modules/module-preview-screen'

export const dynamic = 'force-dynamic'

/**
 * Generic screen for a module (/modules/<slug>).
 *
 * Auth mirrors the (app) shell: identity + profile come from the
 * request-cached auth context. Access is role-gated from the registry, and
 * the screen itself is read-only: rows are loaded through the caller's
 * RLS-scoped client by getModuleData().
 */
export default async function ModulePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const module = getModule(slug)

  // Unknown module, or one that has its own dedicated route.
  if (!module || module.href) notFound()

  const auth = await loadAuthContext()

  if (auth.kind === 'unauthenticated') {
    redirect(`/info?redirect=/modules/${slug}`)
  }

  if (auth.kind !== 'ok') {
    redirect('/dashboard')
  }

  const isAdmin =
    auth.profile.user.role === 'admin' || auth.profile.user.role === 'super_admin'

  if (module.roles === 'admin' && !isAdmin) {
    redirect('/dashboard')
  }

  const data = await getModuleData(module, isAdmin)

  // Write access mirrors RLS: admin-only entities need an admin; owner-scoped
  // ones are open to any signed-in user (the database decides per row).
  const entity = entitiesForModule(slug)[0]
  const canWrite = Boolean(entity) && (!entity.adminOnly || isAdmin)

  return (
    <ModulePreviewScreen module={module} preview={data} canWrite={canWrite} />
  )
}
