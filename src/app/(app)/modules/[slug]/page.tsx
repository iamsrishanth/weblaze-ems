import { notFound, redirect } from 'next/navigation'

import { createClient } from '@/lib/supabase/server'
import { getModule } from '@/lib/modules'
import { getModulePreview } from '@/lib/module-previews'
import { ModulePreviewScreen } from '@/components/modules/module-preview-screen'

export const dynamic = 'force-dynamic'

/**
 * Generic screen for a UI-only module (/modules/<slug>).
 *
 * Auth mirrors the (app) shell. Access is role-gated from the registry, and
 * the screen itself renders sample data only — no queries are issued here.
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

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect(`/info?redirect=/modules/${slug}`)
  }

  const { data: profile } = await supabase
    .from('app_user')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()

  const isAdmin =
    profile?.role === 'admin' || profile?.role === 'super_admin'

  if (module.roles === 'admin' && !isAdmin) {
    redirect('/dashboard')
  }

  const preview = getModulePreview(slug)

  if (!preview) {
    notFound()
  }

  return <ModulePreviewScreen module={module} preview={preview} />
}
