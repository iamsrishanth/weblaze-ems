'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2, PlusIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

import {
  createModuleRecord,
  getEntityFormOptions,
  type EntityFormOptions,
} from '@/app/(app)/modules/actions'
import type { ModuleEntity, ModuleField } from '@/lib/module-entities'

/**
 * "New record" dialog for a module entity.
 *
 * The form is generated from the entity's field definitions
 * (src/lib/module-entities.ts); the server action re-validates with the same
 * definitions, so client-side checks are only for fast feedback.
 */
export function ModuleCreateDialog({
  entity,
  defaults,
}: {
  entity: ModuleEntity
  /** Pre-filled values, e.g. the acting user's id for owner-scoped tables. */
  defaults?: Record<string, string>
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const [options, setOptions] = useState<EntityFormOptions | null>(null)
  const [values, setValues] = useState<Record<string, string>>(() =>
    initialValues(entity, defaults)
  )
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Dropdown data is fetched lazily, on first open.
  useEffect(() => {
    if (!open || options) return
    let alive = true
    getEntityFormOptions(entity.key).then((res) => {
      if (!alive) return
      if (res.success) setOptions(res.data)
      else toast.error(res.error)
    })
    return () => {
      alive = false
    }
  }, [open, options, entity.key])

  function set(name: string, value: string) {
    setValues((v) => ({ ...v, [name]: value }))
    setErrors((e) => {
      if (!e[name]) return e
      const next = { ...e }
      delete next[name]
      return next
    })
  }

  function clientValidate(): boolean {
    const next: Record<string, string> = {}
    for (const f of entity.fields) {
      const v = values[f.name]
      if (f.required && (v === undefined || v === '')) {
        next[f.name] = `${f.label} is required`
      }
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  function submit() {
    if (!clientValidate()) return
    startTransition(async () => {
      const payload: Record<string, unknown> = {}
      for (const f of entity.fields) {
        const raw = values[f.name]
        if (raw === undefined || raw === '') continue
        payload[f.name] = f.kind === 'boolean' ? raw === 'true' : raw
      }
      const res = await createModuleRecord(entity.key, payload)
      if (res.success) {
        toast.success(`${entity.label} created`)
        setOpen(false)
        setValues(initialValues(entity, defaults))
        router.refresh()
      } else {
        if (res.issues?.length) {
          setErrors(
            Object.fromEntries(res.issues.map((i) => [String(i.path[0]), i.message]))
          )
        }
        toast.error(res.error || `Failed to create ${entity.label.toLowerCase()}`)
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" />}>
        <PlusIcon className="size-3.5" />
        New {entity.label.toLowerCase()}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New {entity.label.toLowerCase()}</DialogTitle>
          <DialogDescription>
            Saved to the database immediately. Required fields are marked.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-1">
          {entity.fields.map((f) => (
            <Field
              key={f.name}
              field={f}
              value={values[f.name] ?? ''}
              error={errors[f.name]}
              options={options}
              onChange={(v) => set(f.name, v)}
            />
          ))}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={pending}
          >
            Cancel
          </Button>
          <Button onClick={submit} disabled={pending}>
            {pending && <Loader2 className="size-3.5 animate-spin" />}
            Create
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function initialValues(
  entity: ModuleEntity,
  defaults?: Record<string, string>
): Record<string, string> {
  const v: Record<string, string> = {}
  for (const f of entity.fields) {
    if (defaults?.[f.name] !== undefined) v[f.name] = defaults[f.name]
    else if (f.defaultValue !== undefined) v[f.name] = String(f.defaultValue)
    else if (f.kind === 'date') v[f.name] = new Date().toISOString().slice(0, 10)
    else if (f.kind === 'month') v[f.name] = new Date().toISOString().slice(0, 7)
  }
  return v
}

function Field({
  field,
  value,
  error,
  options,
  onChange,
}: {
  field: ModuleField
  value: string
  error?: string
  options: EntityFormOptions | null
  onChange: (v: string) => void
}) {
  const id = `field-${field.name}`

  if (field.kind === 'select' || field.kind === 'user' || field.kind === 'ref' || field.kind === 'boolean') {
    const choices =
      field.kind === 'user'
        ? options?.users ?? []
        : field.kind === 'ref'
          ? options?.refs[field.refTable ?? ''] ?? []
          : field.kind === 'boolean'
            ? [
                { value: 'true', label: 'Yes' },
                { value: 'false', label: 'No' },
              ]
            : field.options ?? []

    return (
      <div className="grid gap-1.5">
        <Label htmlFor={id}>
          {field.label}
          {field.required && <span className="text-status-negative"> *</span>}
        </Label>
        <Select value={value || null} onValueChange={(v) => onChange(String(v ?? ''))}>
          <SelectTrigger id={id} className="w-full">
            <SelectValue placeholder={field.kind === 'user' || field.kind === 'ref' ? `Select ${field.label.toLowerCase()}` : 'Select'}>
              {(v: unknown) =>
                choices.find((c) => c.value === v)?.label ??
                (v ? String(v) : undefined)
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {choices.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {error && <p className="text-xs text-status-negative">{error}</p>}
      </div>
    )
  }

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>
        {field.label}
        {field.required && <span className="text-status-negative"> *</span>}
      </Label>
      {field.kind === 'textarea' ? (
        <Textarea
          id={id}
          value={value}
          placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <Input
          id={id}
          type={
            field.kind === 'number'
              ? 'number'
              : field.kind === 'date'
                ? 'date'
                : field.kind === 'month'
                  ? 'month'
                  : 'text'
          }
          value={value}
          placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {error && <p className="text-xs text-status-negative">{error}</p>}
    </div>
  )
}
