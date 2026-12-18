import { useState } from 'react'
import Dialog from '@/shared/ui/Dialog'
import DialogActions from '@/shared/ui/DialogActions'

/**
 * Confirms a destructive or hard-to-undo action. `confirm` is
 * `{ title, description?, confirmLabel?, danger?, onConfirm }` or null when
 * closed; `onConfirm` may be async: a rejection keeps the dialog open and shows
 * `describeError(error)` (when given) or a generic line.
 *
 * @param {object} props
 * @param {object | null} props.confirm
 * @param {() => void} props.onClose
 * @param {(error: unknown) => string} [props.describeError]
 */
function ConfirmDialog({ confirm, onClose, describeError }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const close = () => {
    setError('')
    onClose()
  }
  async function run() {
    setError('')
    setBusy(true)
    try {
      await confirm.onConfirm()
      close()
    } catch (err) {
      setError(
        describeError?.(err) ?? 'Something went wrong. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog
      open={Boolean(confirm)}
      onClose={close}
      title={confirm?.title ?? ''}
      description={confirm?.description}
    >
      <DialogActions
        onCancel={close}
        onSubmit={run}
        submitLabel={confirm?.confirmLabel ?? 'Confirm'}
        danger={confirm?.danger}
        isLoading={busy}
        error={error}
      />
    </Dialog>
  )
}

export default ConfirmDialog
