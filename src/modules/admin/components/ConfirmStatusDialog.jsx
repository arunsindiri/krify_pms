import { useState } from 'react'
import { describeAdminError } from '@/modules/admin/lib/adminErrors'
import Dialog from '@/shared/ui/Dialog'
import DialogActions from '@/shared/ui/DialogActions'

/**
 * Confirms deactivating or reactivating a user (PATCH /users/{id} status with
 * the user version). `target` is { member, status } or null when closed.
 */
function ConfirmStatusDialog({ target, onClose, onConfirm, isSaving }) {
  const [error, setError] = useState('')
  const deactivating = target?.status === 'deactivated'
  const name = target?.member.user.displayName || target?.member.user.email

  const close = () => {
    setError('')
    onClose()
  }

  async function confirm() {
    setError('')
    try {
      await onConfirm({
        id: target.member.user.id,
        status: target.status,
        version: target.member.user.version,
      })
      close()
    } catch (err) {
      setError(describeAdminError(err).message)
    }
  }

  return (
    <Dialog
      open={Boolean(target)}
      onClose={close}
      title={deactivating ? 'Deactivate member' : 'Reactivate member'}
      description={
        target
          ? deactivating
            ? `${name} will no longer be able to sign in. You can reactivate them later.`
            : `${name} will be able to sign in again.`
          : undefined
      }
    >
      <DialogActions
        onCancel={close}
        onSubmit={confirm}
        submitLabel={deactivating ? 'Deactivate' : 'Reactivate'}
        danger={deactivating}
        isLoading={isSaving}
        error={error}
      />
    </Dialog>
  )
}

export default ConfirmStatusDialog
