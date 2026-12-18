import { useId } from 'react'

// Native <input type="checkbox"> with a label associated through htmlFor, so
// clicking the label toggles it and Space works natively. Follows the same
// helper/error, controlled (`checked` + `onChange`) or uncontrolled
// (`defaultChecked`), and `className` conventions as Input; `className` applies
// to the checkbox itself. The parent owns validation and submission.
function Checkbox({
  label,
  id,
  error,
  helperText,
  className,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ref,
  ...rest
}) {
  const generatedId = useId()
  const checkboxId = id ?? generatedId
  const helperId = helperText ? `${checkboxId}-helper` : undefined
  const errorId =
    typeof error === 'string' && error ? `${checkboxId}-error` : undefined
  const describedBy =
    [ariaDescribedBy, helperId, errorId].filter(Boolean).join(' ') || undefined

  const classes = [
    'peer mt-1 size-4 shrink-0 rounded accent-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed',
    // The native box ignores border color, so an invalid box gets a danger
    // outline (the focus ring replaces it while focused).
    error && 'outline-2 outline-offset-1 outline-danger',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="w-full">
      <div className="flex items-start gap-2">
        <input
          ref={ref}
          {...rest}
          id={checkboxId}
          type="checkbox"
          className={classes}
          aria-invalid={error ? true : ariaInvalid}
          aria-describedby={describedBy}
        />
        {label && (
          <label
            htmlFor={checkboxId}
            className="min-w-0 break-words py-0.5 text-sm text-fg peer-disabled:cursor-not-allowed peer-disabled:text-fg-muted"
          >
            {label}
            {rest.required && (
              <span aria-hidden="true" className="text-danger">
                {' '}
                *
              </span>
            )}
          </label>
        )}
      </div>
      {helperText && (
        <p
          id={helperId}
          className="mt-1 break-words pl-6 text-xs text-fg-muted"
        >
          {helperText}
        </p>
      )}
      {errorId && (
        <p id={errorId} className="mt-1 break-words pl-6 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

export default Checkbox
