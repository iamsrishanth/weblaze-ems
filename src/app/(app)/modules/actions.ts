'use server'

import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { authenticatedAction, requireRole } from '@/lib/auth/require-role'
import {
  getEntity,
  schemaForEntity,
  type ModuleEntity,
} from '@/lib/module-entities'
import type { ActionResult } from '@/types'
import { revalidatePath } from 'next/cache'

// ============================================================================
// Generic module record actions
//
// One validated, RLS-scoped action per operation, parameterised by the entity
// registry (src/lib/module-entities.ts). RLS remains the real authorisation
// boundary: admin-only tables reject non-admins in the database even if a
// caller bypasses the UI.
// ============================================================================

const entityKeySchema = z.object({ entity: z.string().min(1) })

function entityOrThrow(key: string): ModuleEntity {
  const entity = getEntity(key)
  if (!entity) throw new Error(`Unknown entity: ${key}`)
  return entity
}

// ----------------------------------------------------------------------------
// createModuleRecord
// ----------------------------------------------------------------------------

export async function createModuleRecord(
  entityKey: string,
  rawInput: unknown
): Promise<ActionResult<{ id: string }>> {
  const entity = getEntity(entityKey)
  if (!entity) {
    return { success: false, error: 'Unknown entity', code: 'VALIDATION_ERROR' }
  }

  const action = authenticatedAction({
    schema: schemaForEntity(entity),
    roles: ['employee', 'admin', 'super_admin'],
    handler: async ({ input, profile }) => {
      const supabase = await createClient()
      const payload: Record<string, unknown> = { ...(input as Record<string, unknown>) }

      // Structural fields the user never types.
      if (entity.ownerColumn) payload[entity.ownerColumn] = profile.user.id
      if (entity.statusColumn && payload[entity.statusColumn] === undefined) {
        payload[entity.statusColumn] =
          entity.adminOnly ? 'in_progress' : 'submitted'
      }
      // Human references (claim_no, pass_no, voucher_no) come from column
      // defaults backed by sequences (migration 016), so RLS can't cause a
      // collision between two users numbering from their own visible rows.

      const { data, error } = await supabase
        .from(entity.table)
        .insert(payload)
        .select('id')
        .single<{ id: string }>()

      if (error) {
        console.error(`[createModuleRecord:${entity.key}]`, error)
        if (error.code === '23505') {
          throw new Error('A record with those details already exists')
        }
        if (error.code === '42501') {
          throw new Error('You are not allowed to create this record')
        }
        throw new Error('Failed to create record')
      }

      revalidatePath(`/modules/${entity.module}`)
      return { id: data.id }
    },
  })

  return action(rawInput)
}

// ----------------------------------------------------------------------------
// updateModuleRecordStatus
// ----------------------------------------------------------------------------

const updateStatusSchema = z.object({
  id: z.string().uuid('Invalid record id'),
  status: z.string().min(1),
})

export async function updateModuleRecordStatus(
  entityKey: string,
  rawInput: unknown
): Promise<ActionResult<{ ok: boolean }>> {
  const entity = getEntity(entityKey)
  if (!entity?.statusColumn) {
    return { success: false, error: 'Unknown entity', code: 'VALIDATION_ERROR' }
  }

  const action = authenticatedAction({
    schema: updateStatusSchema,
    roles: ['employee', 'admin', 'super_admin'],
    handler: async ({ input }) => {
      const supabase = await createClient()
      const updates: Record<string, unknown> = {
        [entity.statusColumn!]: input.status,
      }
      // Keep resolution timestamps consistent where the table has one.
      if (entity.table === 'concern' && input.status === 'done') {
        updates.resolved_at = new Date().toISOString()
      }

      const { data, error } = await supabase
        .from(entity.table)
        .update(updates)
        .eq('id', input.id)
        .select('id')

      if (error) {
        console.error(`[updateModuleRecordStatus:${entity.key}]`, error)
        throw new Error('Failed to update status')
      }
      if (!data || data.length === 0) {
        throw new Error('Record not found or not editable by you')
      }

      revalidatePath(`/modules/${entity.module}`)
      return { ok: true }
    },
  })

  return action(rawInput)
}

// ----------------------------------------------------------------------------
// deleteModuleRecord
// ----------------------------------------------------------------------------

const deleteSchema = z.object({ id: z.string().uuid('Invalid record id') })

export async function deleteModuleRecord(
  entityKey: string,
  rawInput: unknown
): Promise<ActionResult<{ ok: boolean }>> {
  const entity = getEntity(entityKey)
  if (!entity) {
    return { success: false, error: 'Unknown entity', code: 'VALIDATION_ERROR' }
  }

  const action = authenticatedAction({
    schema: deleteSchema,
    roles: ['employee', 'admin', 'super_admin'],
    handler: async ({ input }) => {
      const supabase = await createClient()

      const { data, error } = await supabase
        .from(entity.table)
        .delete()
        .eq('id', input.id)
        .select('id')

      if (error) {
        console.error(`[deleteModuleRecord:${entity.key}]`, error)
        throw new Error('Failed to delete record')
      }
      if (!data || data.length === 0) {
        throw new Error('Record not found or not deletable by you')
      }

      revalidatePath(`/modules/${entity.module}`)
      return { ok: true }
    },
  })

  return action(rawInput)
}

// ----------------------------------------------------------------------------
// getEntityFormOptions
//
// Dropdown data for the create form: active users and the rows of any table a
// `ref` field points at (accounts, ledgers).
// ----------------------------------------------------------------------------

export interface EntityFormOptions {
  users: { value: string; label: string }[]
  refs: Record<string, { value: string; label: string }[]>
}

export async function getEntityFormOptions(
  entityKey: string
): Promise<ActionResult<EntityFormOptions>> {
  try {
    const entity = entityOrThrow(entityKey)
    await requireRole(['employee', 'admin', 'super_admin'])
    const supabase = await createClient()

    const needsUsers = entity.fields.some((f) => f.kind === 'user')
    const refTables = [
      ...new Set(
        entity.fields
          .filter((f) => f.kind === 'ref' && f.refTable)
          .map((f) => f.refTable as string)
      ),
    ]

    const [users, ...refResults] = await Promise.all([
      needsUsers
        ? supabase
            .from('app_user')
            .select('id, name')
            .eq('status', 'active')
            .order('name')
        : Promise.resolve({ data: [] as { id: string; name: string }[] }),
      ...refTables.map((t) => {
        const label =
          entity.fields.find((f) => f.refTable === t)?.refLabelColumn ?? 'name'
        return supabase.from(t).select(`id, ${label}`).order(label)
      }),
    ])

    const refs: EntityFormOptions['refs'] = {}
    refTables.forEach((t, i) => {
      const label =
        entity.fields.find((f) => f.refTable === t)?.refLabelColumn ?? 'name'
      refs[t] = ((refResults[i]?.data ?? []) as any[]).map((r) => ({
        value: String(r.id),
        label: String(r[label] ?? r.id),
      }))
    })

    return {
      success: true,
      data: {
        users: ((users?.data ?? []) as { id: string; name: string }[]).map((u) => ({
          value: u.id,
          label: u.name,
        })),
        refs,
      },
    }
  } catch (error) {
    console.error('[getEntityFormOptions]', error)
    return { success: false, error: 'Failed to load form options' }
  }
}
