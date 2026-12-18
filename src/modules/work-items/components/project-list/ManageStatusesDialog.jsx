import { useState } from 'react'
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react'
import { describeAdminError } from '@/modules/admin'
import Badge from '@/shared/ui/Badge'
import BrandLoader from '@/shared/ui/BrandLoader'
import Button from '@/shared/ui/Button'
import Checkbox from '@/shared/ui/Checkbox'
import Dialog from '@/shared/ui/Dialog'
import DialogActions from '@/shared/ui/DialogActions'
import ErrorState from '@/shared/ui/ErrorState'
import Input from '@/shared/ui/Input'
import Select from '@/shared/ui/Select'

const CATEGORIES = [
  { id: 'not_started', label: 'Not started' },
  { id: 'in_progress', label: 'In progress' },
  { id: 'completed', label: 'Completed' },
]

const CATEGORY_LABELS = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c.label]),
)

const COLOR_PRESETS = [
  '#8A94A6',
  '#0052FF',
  '#E67E22',
  '#12B76A',
  '#7B61FF',
  '#EF4444',
  '#EC4899',
]

function StatusForm({ initial, onCancel, onSave, submitLabel }) {
  const [name, setName] = useState(initial?.name ?? '')
  const [category, setCategory] = useState(initial?.category ?? 'in_progress')
  const [color, setColor] = useState(initial?.color ?? '#0052FF')
  const [showOnBoard, setShowOnBoard] = useState(initial?.showOnBoard ?? true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const inUse = (initial?.itemCount ?? 0) > 0

  async function submit(event) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Enter a status name.')
      return
    }
    if (!/^#[0-9A-Fa-f]{6}$/.test(color)) {
      setError('Enter a valid hex colour (e.g. #0052FF).')
      return
    }
    setError('')
    setSaving(true)
    try {
      await onSave({
        name: trimmed,
        category,
        color,
        showOnBoard,
      })
    } catch (err) {
      setError(describeAdminError(err).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={submit}
      className="space-y-3 rounded-xl border border-border bg-page p-3"
      noValidate
    >
      <Input
        label="Status name"
        placeholder="e.g. QA Review"
        value={name}
        maxLength={255}
        onChange={(e) => setName(e.target.value)}
      />
      <Select
        label="Category"
        value={category}
        disabled={inUse}
        onChange={(e) => setCategory(e.target.value)}
      >
        {CATEGORIES.map((c) => (
          <option key={c.id} value={c.id}>
            {c.label}
          </option>
        ))}
      </Select>
      {inUse && (
        <p className="text-xs text-fg-muted">
          Category cannot be changed while work items use this status.
        </p>
      )}
      <div className="space-y-1.5">
        <span className="block text-sm font-medium text-fg">Colour</span>
        <div className="flex flex-wrap items-center gap-2">
          {COLOR_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              aria-label={`Select colour ${preset}`}
              onClick={() => setColor(preset)}
              style={{ backgroundColor: preset }}
              className={`size-6 rounded-full border-2 ${color.toUpperCase() === preset.toUpperCase() ? 'border-fg ring-2 ring-focus' : 'border-transparent'}`}
            />
          ))}
          <Input
            aria-label="Hex colour"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="w-28"
          />
        </div>
      </div>
      <Checkbox
        label="Show as a column on Board view"
        checked={showOnBoard}
        onChange={(e) => setShowOnBoard(e.target.checked)}
      />
      <DialogActions
        onCancel={onCancel}
        submitLabel={submitLabel}
        isLoading={saving}
        error={error}
      />
    </form>
  )
}

function DeleteStatusPanel({ statusItem, statuses, onCancel, onDelete }) {
  const targets = statuses.filter((s) => s.id !== statusItem.id)
  const [needsMove, setNeedsMove] = useState(
    () => (statusItem.itemCount ?? 0) > 0,
  )
  const [moveItemsTo, setMoveItemsTo] = useState(() => targets[0]?.id ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    if (targets.length === 0) return
    setError('')
    setSaving(true)
    try {
      await onDelete({
        statusItem,
        moveItemsTo: needsMove ? moveItemsTo : undefined,
      })
    } catch (err) {
      const code = err?.response?.data?.error?.code
      if (code === 'STATUS_IN_USE') {
        setNeedsMove(true)
        if (!moveItemsTo && targets[0]) setMoveItemsTo(targets[0].id)
      }
      setError(describeAdminError(err).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={submit}
      className="space-y-3 rounded-xl border border-danger/30 bg-danger-subtle/30 p-3"
      noValidate
    >
      <p className="text-sm font-medium text-fg">Delete “{statusItem.name}”?</p>
      <p className="text-xs text-fg-secondary">
        {needsMove
          ? 'Work items currently using this status must be moved to another status.'
          : 'This archives the status. Its name stays reserved in this project.'}
      </p>
      {needsMove && targets.length > 0 && (
        <Select
          label="Move work items to"
          value={moveItemsTo}
          onChange={(e) => setMoveItemsTo(e.target.value)}
        >
          {targets.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </Select>
      )}
      <DialogActions
        onCancel={onCancel}
        submitLabel="Delete status"
        danger
        isLoading={saving}
        disabled={targets.length === 0 || (needsMove && !moveItemsTo)}
        error={error}
      />
    </form>
  )
}

/**
 * Status management dialog under Customize: list, create, edit, reorder, and delete
 * project StatusDefinitions according to backend rules and permissions.
 */
function ManageStatusesDialog({
  open,
  statuses,
  statusesState,
  canManage,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
  onMove,
}) {
  const [mode, setMode] = useState(null) // null | { kind: 'create' } | { kind: 'edit', status } | { kind: 'delete', status }
  const [busyId, setBusyId] = useState(null)
  const [bannerError, setBannerError] = useState('')

  if (!open) return null

  const isLoadingInitial = Boolean(
    statusesState?.isPending && !statusesState?.hasData,
  )
  const isErrorInitial = Boolean(
    statusesState?.isError && !statusesState?.hasData,
  )
  const isErrorRefresh = Boolean(
    statusesState?.isError && statusesState?.hasData,
  )

  const move = async (statusItem, index, delta) => {
    const targetIdx = index + delta
    if (targetIdx < 0 || targetIdx >= statuses.length) return
    let afterId
    if (delta < 0) {
      afterId = targetIdx === 0 ? null : statuses[targetIdx - 1].id
    } else {
      afterId = statuses[targetIdx].id
    }
    setBannerError('')
    setBusyId(statusItem.id)
    try {
      await onMove({
        id: statusItem.id,
        afterId,
        version: statusItem.version,
      })
    } catch (err) {
      setBannerError(describeAdminError(err).message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Manage statuses"
      description="Configure project statuses, workflow categories, board visibility, and column order."
    >
      <div className="space-y-4">
        {bannerError && (
          <p role="alert" className="text-sm text-danger">
            {bannerError}
          </p>
        )}
        {isErrorRefresh && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 rounded-lg border border-danger/30 bg-danger-subtle/30 px-3 py-2 text-xs text-danger"
          >
            <span>Could not refresh statuses. Showing last loaded data.</span>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => statusesState.refetch?.()}
            >
              Retry
            </Button>
          </div>
        )}

        {isLoadingInitial ? (
          <div className="py-8">
            <BrandLoader size="sm" label="Loading statuses" />
          </div>
        ) : isErrorInitial ? (
          <ErrorState
            title="Could not load statuses"
            message={describeAdminError(statusesState.error).message}
            onRetry={() => statusesState.refetch?.()}
          />
        ) : (
          <ul className="max-h-80 space-y-1.5 overflow-auto">
            {statuses.map((statusItem, index) => (
              <li
                key={statusItem.id}
                className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2"
              >
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: statusItem.color || '#8A94A6' }}
                  className="size-3 shrink-0 rounded-full"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate font-medium text-fg">
                      {statusItem.name}
                    </span>
                    {statusItem.isDefault && (
                      <Badge variant="brand">Default</Badge>
                    )}
                    {statusItem.showOnBoard === false && (
                      <Badge variant="neutral">Hidden on board</Badge>
                    )}
                  </span>
                  <span className="block text-xs text-fg-muted">
                    {CATEGORY_LABELS[statusItem.category] ??
                      statusItem.category}
                    {typeof statusItem.itemCount === 'number'
                      ? ` · ${statusItem.itemCount} item${statusItem.itemCount === 1 ? '' : 's'}`
                      : ''}
                  </span>
                </span>
                {canManage && (
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Move ${statusItem.name} left`}
                      disabled={index === 0 || busyId === statusItem.id}
                      onClick={() => move(statusItem, index, -1)}
                    >
                      <ArrowUp className="size-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Move ${statusItem.name} right`}
                      disabled={
                        index === statuses.length - 1 ||
                        busyId === statusItem.id
                      }
                      onClick={() => move(statusItem, index, 1)}
                    >
                      <ArrowDown className="size-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      aria-label={`Edit ${statusItem.name}`}
                      onClick={() =>
                        setMode({ kind: 'edit', status: statusItem })
                      }
                    >
                      <Pencil className="size-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      aria-label={`Delete ${statusItem.name}`}
                      disabled={statuses.length <= 1}
                      onClick={() =>
                        setMode({ kind: 'delete', status: statusItem })
                      }
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        {canManage && mode?.kind === 'create' && (
          <StatusForm
            submitLabel="Add status"
            onCancel={() => setMode(null)}
            onSave={async (values) => {
              await onCreate(values)
              setMode(null)
            }}
          />
        )}

        {canManage && mode?.kind === 'edit' && (
          <StatusForm
            key={`${mode.status.id}-${mode.status.version}`}
            initial={mode.status}
            submitLabel="Save status"
            onCancel={() => setMode(null)}
            onSave={async (values) => {
              await onUpdate({
                statusItem: mode.status,
                changes: values,
              })
              setMode(null)
            }}
          />
        )}

        {canManage && mode?.kind === 'delete' && (
          <DeleteStatusPanel
            key={mode.status.id}
            statusItem={mode.status}
            statuses={statuses}
            onCancel={() => setMode(null)}
            onDelete={async ({ statusItem, moveItemsTo }) => {
              await onDelete({ statusItem, moveItemsTo })
              setMode(null)
            }}
          />
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          {canManage && !mode ? (
            <Button
              variant="secondary"
              size="sm"
              className="gap-1.5"
              onClick={() => setMode({ kind: 'create' })}
            >
              <Plus className="size-4" aria-hidden="true" /> Add status
            </Button>
          ) : (
            <span />
          )}
          <Button onClick={onClose}>Done</Button>
        </div>
      </div>
    </Dialog>
  )
}

export default ManageStatusesDialog
