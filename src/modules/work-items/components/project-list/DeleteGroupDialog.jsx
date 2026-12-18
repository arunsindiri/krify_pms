import { useState } from 'react'
import { describeAdminError } from '@/modules/admin'
import Dialog from '@/shared/ui/Dialog'
import DialogActions from '@/shared/ui/DialogActions'
import Select from '@/shared/ui/Select'

/**
 * Confirmation dialog for deleting a project group (section).
 * If the group contains work items (`itemCount > 0` or backend `GROUP_NOT_EMPTY`),
 * lets the user choose a target group via `moveItemsTo`.
 */
function DeleteGroupDialog({ group, groups, onClose, onConfirm }) {
  const targets = groups.filter((g) => g.id !== group?.id)
  const [needsMove, setNeedsMove] = useState(() => (group?.itemCount ?? 0) > 0)
  const [moveItemsTo, setMoveItemsTo] = useState(() => targets[0]?.id ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  if (!group) return null

  const onlyGroup = targets.length === 0

  async function submit(event) {
    event.preventDefault()
    if (onlyGroup) return
    if (needsMove && !moveItemsTo) {
      setError('Select a group to move existing work items to.')
      return
    }
    setError('')
    setSaving(true)
    try {
      await onConfirm({
        group,
        moveItemsTo: needsMove ? moveItemsTo : undefined,
      })
      onClose()
    } catch (err) {
      const code = err?.response?.data?.error?.code
      if (code === 'GROUP_NOT_EMPTY') {
        setNeedsMove(true)
        if (!moveItemsTo && targets[0]) setMoveItemsTo(targets[0].id)
      }
      setError(describeAdminError(err).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Delete section?"
      description={
        onlyGroup
          ? 'Every project must keep at least one section.'
          : needsMove
            ? `“${group.name}” has work items. Choose which section should receive them before deleting.`
            : `Delete “${group.name}”? This cannot be undone.`
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {needsMove && !onlyGroup && (
          <Select
            label="Move work items to"
            value={moveItemsTo}
            onChange={(e) => setMoveItemsTo(e.target.value)}
          >
            {targets.map((target) => (
              <option key={target.id} value={target.id}>
                {target.name}
              </option>
            ))}
          </Select>
        )}
        <DialogActions
          onCancel={onClose}
          submitLabel="Delete section"
          danger
          isLoading={saving}
          disabled={onlyGroup || (needsMove && !moveItemsTo)}
          error={error}
        />
      </form>
    </Dialog>
  )
}

export default DeleteGroupDialog
