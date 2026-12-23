import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

/**
 * GET /api/export/attendance?month=2026-05&userId=...&format=csv
 *
 * Exports attendance records as CSV. Scoped by role:
 * - Employee: own records only
 * - Admin: own department
 * - Super Admin: all records
 */
export async function GET(request: Request) {
  try {
    const supabase = await createClient()
    
    // Auth check — asymmetric signing keys are configured, so this verifies
    // locally against the cached JWKS instead of calling the Auth server.
    const { data: claimsData } = await supabase.auth.getClaims()
    const user = claimsData?.claims
    if (!user?.sub) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const { data: profile } = await supabase
      .from('app_user')
      .select('role, department_id')
      .eq('id', user.sub)
      .maybeSingle()
    
    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 403 })
    }
    
    const { searchParams } = new URL(request.url)
    const month = searchParams.get('month') // YYYY-MM
    const userId = searchParams.get('userId')
    
    // Build query. Paginated in batches of 1000: PostgREST silently caps an
    // unpaginated response (max-rows), so a big export would lose rows.
    const header = 'Name,Email,Date,Check In,Check Out,Status,Hours'
    const rows: string[] = []
    const PAGE = 1000

    for (let from = 0; ; from += PAGE) {
      let query = supabase
        .from('attendance')
        .select('*, app_user!inner(name, email, department_id)')
        .order('work_date', { ascending: false })
        .range(from, from + PAGE - 1)

      // Role-based scoping
      if (profile.role === 'employee') {
        query = query.eq('user_id', user.sub)
      } else if (profile.role === 'admin') {
        query = query.eq('app_user.department_id', profile.department_id!)
      }
      // super_admin sees all

      if (month) {
        query = query.gte('work_date', `${month}-01`).lt('work_date', getNextMonth(month))
      }

      if (userId && profile.role !== 'employee') {
        query = query.eq('user_id', userId)
      }

      const { data, error } = await query

      if (error) throw error

      const batch = (data as any[]) ?? []
      for (const r of batch) {
        const name = r.app_user?.name ?? ''
        const email = r.app_user?.email ?? ''
        rows.push(`"${name}","${email}","${r.work_date}","${r.check_in_at || ''}","${r.check_out_at || ''}","${r.status}","${r.total_hours || ''}"`)
      }

      if (batch.length < PAGE) break
    }

    const csv = [header, ...rows].join('\n')
    
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename=attendance-${month || 'all'}.csv`,
      },
    })
  } catch (err) {
    console.error('[Export Attendance] Error:', err)
    return NextResponse.json({ error: 'Export failed' }, { status: 500 })
  }
}

function getNextMonth(month: string): string {
  const [y, m] = month.split('-').map(Number)
  if (m === 12) return `${y + 1}-01`
  return `${y}-${String(m + 1).padStart(2, '0')}`
}
