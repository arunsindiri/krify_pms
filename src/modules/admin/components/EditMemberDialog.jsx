import { useState } from 'react'
import { describeAdminError } from '@/modules/admin/lib/adminErrors'
import Dialog from '@/shared/ui/Dialog'
import DialogActions from '@/shared/ui/DialogActions'
import Input from '@/shared/ui/Input'

/** Edits a member's profile fields: name, job title and time zone. */
function EditMemberDialog({ user, open, onClose, onSubmit, isSaving }) {
  const [values, setValues] = useState(null)
  const [error, setError] = useState('')
  const current = values ?? {
    displayName: user?.displayName ?? '',
    jobTitle: user?.jobTitle ?? '',
    timezone: user?.timezone ?? '',
  }
  const set = (key) => (event) =>
    setValues({ ...current, [key]: event.target.value })
  const close = () => {
    setValues(null)
    setError('')
    onClose()
  }

  async function submit(event) {
    event.preventDefault()
    if (!current.displayName.trim()) {
      setError('Enter a name.')
      return
    }
    setError('')
    try {
      await onSubmit({
        id: user.id,
        version: user.version,
        changes: {
          displayName: current.displayName.trim(),
          jobTitle: current.jobTitle.trim() || null,
          timezone: current.timezone.trim() || undefined,
        },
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
      title="Edit member"
      description="Update this member's profile details."
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input
          label="Name"
          value={current.displayName}
          maxLength={255}
          onChange={set('displayName')}
        />
        <Input
          label="Job title"
          value={current.jobTitle}
          maxLength={255}
          onChange={set('jobTitle')}
        />
        <Input
          label="Time zone"
          value={current.timezone}
          onChange={set('timezone')}
          helperText="For example Asia/Kolkata"
        />
        <DialogActions
          onCancel={close}
          submitLabel="Save changes"
          isLoading={isSaving}
          error={error}
        />
      </form>
    </Dialog>
  )
}

export default EditMemberDialog
