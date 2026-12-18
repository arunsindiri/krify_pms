import { useId } from 'react'

const CONTROL_CLASSES =
  'block w-full resize-y rounded-lg border bg-surface px-3 py-2 text-sm text-fg placeholder:text-fg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:bg-surface-disabled disabled:text-fg-muted read-only:bg-page'

// Native <textarea> following the same labeling, helper/error, controlled or
// uncontrolled, and `className` conventions as Input. Resizes vertically;
// `rows` and the native length attributes (`maxLength`, `minLength`) pass
// through. The parent owns validation and submission.
function Textarea({
  label,
  id,
  rows = 3,
  error,
  helperText,
  className,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ref,
  ...rest
}) {
  const generatedId = useId()
  const textareaId = id ?? generatedId
  const helperId = helperText ? `${textareaId}-helper` : undefined
  const errorId =
    typeof error === 'string' && error ? `${textareaId}-error` : undefined
  const describedBy =
    [ariaDescribedBy, helperId, errorId].filter(Boolean).join(' ') || undefined

  const classes = [
    CONTROL_CLASSES,
    error ? 'border-danger' : 'border-border-control',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={textareaId}
          className="mb-2 block break-words text-sm font-semibold text-fg"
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
      <textarea
        ref={ref}
        {...rest}
        id={textareaId}
        rows={rows}
        className={classes}
        aria-invalid={error ? true : ariaInvalid}
        aria-describedby={describedBy}
      />
      {helperText && (
        <p id={helperId} className="mt-1 break-words text-xs text-fg-muted">
          {helperText}
        </p>
      )}
      {errorId && (
        <p id={errorId} className="mt-1 break-words text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

export default Textarea
