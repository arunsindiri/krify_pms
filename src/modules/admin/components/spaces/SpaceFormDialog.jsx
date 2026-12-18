import { useRef, useState } from 'react'
import { describeAdminError } from '@/modules/admin/lib/adminErrors'
import Dialog from '@/shared/ui/Dialog'
import DialogActions from '@/shared/ui/DialogActions'
import Input from '@/shared/ui/Input'
import Textarea from '@/shared/ui/Textarea'

const NAME_MAX = 255
const DESCRIPTION_MAX = 5000

/**
 * Creates a space (no `space`) or edits one: name (required, up to 255
 * characters, unique in the organisation ignoring case) and description (up to
 * 5000). `onSubmit({ name, description })` may reject; the backend's rule
 * (for example a taken name) is shown in the dialog.
 */
function SpaceFormDialog({ open, space, onClose, onSubmit }) {
  const nameRef = useRef(null)
  const [values, setValues] = useState(null)
  const [nameError, setNameError] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const current = values ?? {
    name: space?.name ?? '',
    description: space?.description ?? '',
  }
  const set = (key) => (event) =>
    setValues({ ...current, [key]: event.target.value })
  const close = () => {
    setValues(null)
    setNameError('')
    setError('')
    onClose()
  }

  async function submit(event) {
    event.preventDefault()
    const name = current.name.trim()
    if (!name) {
      setNameError('Enter a name.')
      return
    }
    setNameError('')
    setError('')
    setSaving(true)
    try {
      await onSubmit({ name, description: current.description.trim() })
      close()
    } catch (err) {
      setError(describeAdminError(err).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title={space ? 'Edit space' : 'Add space'}
      description={
        space
          ? 'Update the name and description of this space.'
          : 'You become the space admin (Project Manager) of the new space.'
      }
      initialFocusRef={nameRef}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input
          ref={nameRef}
          label="Name"
          value={current.name}
          maxLength={NAME_MAX}
          error={nameError}
          onChange={set('name')}
        />
        <Textarea
          label="Description (optional)"
          value={current.description}
          maxLength={DESCRIPTION_MAX}
          onChange={set('description')}
        />
        <DialogActions
          onCancel={close}
          submitLabel={space ? 'Save changes' : 'Add space'}
          isLoading={saving}
          error={error}
        />
      </form>
    </Dialog>
  )
}

export default SpaceFormDialog
