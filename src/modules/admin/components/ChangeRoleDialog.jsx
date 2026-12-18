import { useState } from 'react'
import { describeAdminError } from '@/modules/admin/lib/adminErrors'
import Dialog from '@/shared/ui/Dialog'
import DialogActions from '@/shared/ui/DialogActions'
import Select from '@/shared/ui/Select'

/**
 * Changes a member's role (PATCH /organisation-members/{id} or
 * /space-members/{id}, with the membership version). `member` is a grid row
 * `{ user, membership }`, or null when closed; `scopeLabel` names the scope.
 */
function ChangeRoleDialog({
  member,
  roles,
  onClose,
  onSubmit,
  isSaving,
  scopeLabel = 'Organisation',
}) {
  const [roleId, setRoleId] = useState(null)
  const [error, setError] = useState('')
  const open = Boolean(member)
  const current = roleId ?? member?.membership?.roleId ?? ''

  const close = () => {
    setRoleId(null)
    setError('')
    onClose()
  }

  async function submit(event) {
    event.preventDefault()
    if (!member?.membership || current === member.membership.roleId) {
      close()
      return
    }
    setError('')
    try {
      await onSubmit({
        memberId: member.membership.id,
        roleId: current,
        version: member.membership.version,
      })
      close()
    } catch (err) {
      setError(describeAdminError(err).message)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Change role"
      description={
        member
          ? `${scopeLabel} role for ${member.user.displayName || member.user.email}.`
          : undefined
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Select
          label="Role"
          value={current}
          onChange={(e) => setRoleId(e.target.value)}
        >
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {role.name}
            </option>
          ))}
        </Select>
        <DialogActions
          onCancel={close}
          submitLabel="Save role"
          isLoading={isSaving}
          error={error}
        />
      </form>
    </Dialog>
  )
}

export default ChangeRoleDialog
