import { useId } from 'react'

const CONTROL_CLASSES =
  'block min-h-10 w-full rounded-lg border bg-surface px-3 py-2 text-sm text-fg placeholder:text-fg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:bg-surface-disabled disabled:text-fg-muted read-only:bg-page'

// Native <input> with an associated label, helper text, and error text.
// - `label` is optional; without one, pass `aria-label` or `aria-labelledby`
//   (a placeholder is not an accessible label).
// - `error` is a message string. When set, the input is marked aria-invalid
//   and the message is linked through aria-describedby.
// - Works controlled (`value` + `onChange`) or uncontrolled (`defaultValue`).
// - `className` is appended to the control's default classes; Tailwind does
//   not resolve conflicts by order, so pass additive classes.
// The parent owns validation and submission.
function Input({
  label,
  id,
  type = 'text',
  error,
  helperText,
  className,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ref,
  ...rest
}) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const helperId = helperText ? `${inputId}-helper` : undefined
  const errorId =
    typeof error === 'string' && error ? `${inputId}-error` : undefined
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
          htmlFor={inputId}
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
      <input
        ref={ref}
        {...rest}
        id={inputId}
        type={type}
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

export default Input
