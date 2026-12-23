import { redirect } from 'next/navigation'
import { loadAuthContext } from '@/lib/auth/require-role'
import { PageHeader } from '@/components/page-header'
import { AdminNav } from './admin-nav'

export const dynamic = 'force-dynamic'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Request-cached context: shares the (app) layout's identity + profile read.
  const auth = await loadAuthContext()

  if (auth.kind === 'unauthenticated') {
    redirect('/login?redirect=/admin/users')
  }

  if (auth.kind !== 'ok' || !['admin', 'super_admin'].includes(auth.profile.user.role)) {
    redirect('/dashboard')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Panel"
        description="Manage users and departments for your organization."
      />

      <AdminNav role={auth.profile.user.role} />

      {children}
    </div>
  )
}
