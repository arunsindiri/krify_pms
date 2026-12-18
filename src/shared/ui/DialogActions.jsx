import Button from '@/shared/ui/Button'

/**
 * The footer of a dialog form: an optional error line, a Cancel button and the
 * primary action. Put it inside the `<form>` (the primary button then submits)
 * or pass `onSubmit` for a dialog without a form.
 *
 * @param {object} props
 * @param {() => void} props.onCancel
 * @param {string} props.submitLabel
 * @param {() => void} [props.onSubmit] Only for a dialog without a form.
 * @param {boolean} [props.isLoading]
 * @param {boolean} [props.disabled]
 * @param {boolean} [props.danger] Style the primary action as destructive.
 * @param {string} [props.error] User-safe error text, announced as an alert.
 */
function DialogActions({
  onCancel,
  submitLabel,
  onSubmit,
  isLoading = false,
  disabled = false,
  danger = false,
  error,
}) {
  return (
    <>
      {error && (
        <p role="alert" className="mb-4 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type={onSubmit ? 'button' : 'submit'}
          variant={danger ? 'danger' : 'primary'}
          isLoading={isLoading}
          disabled={disabled}
          onClick={onSubmit}
        >
          {submitLabel}
        </Button>
      </div>
    </>
  )
}

export default DialogActions
